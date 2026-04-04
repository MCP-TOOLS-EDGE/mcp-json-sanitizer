import type { Env } from "../types/env.js";
import type { PaymentRequirementsService } from "../services/payment-requirements.service.js";
import type { SettlementOrchestrator } from "../services/settlement/settlement-orchestrator.js";
import { jsonResponse } from "../utils/http.js";

export interface PaymentContext {
  requestId?: string;
}

export interface RequestContext {
  request: Request;
  env: Env;
  ctx: ExecutionContext;
  payment: PaymentContext;
}

export type WorkerHandler = (context: RequestContext) => Promise<Response>;

const PAYMENT_SIGNATURE_HEADER = "PAYMENT-SIGNATURE";
const PAYMENT_REQUIRED_HEADER = "PAYMENT-REQUIRED";
const PAYMENT_RESPONSE_HEADER = "PAYMENT-RESPONSE";
const MCP_TOOL_NAME = "json_to_toon_compressor";

interface JsonRpcRequestShape {
  method?: string;
  params?: Record<string, unknown>;
}

function isFreeDiscoveryRequest(request: Request, env: Env): boolean {
  const url = new URL(request.url);
  return request.method === "GET" && url.pathname === (env.MCP_ROUTE ?? "/mcp");
}

async function readJsonRpcRequest(request: Request): Promise<JsonRpcRequestShape | null> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return null;
  }

  try {
    return (await request.clone().json()) as JsonRpcRequestShape;
  } catch {
    return null;
  }
}

function isFreeJsonRpcMethod(payload: JsonRpcRequestShape | null): boolean {
  if (!payload?.method) {
    return true;
  }

  return ["listTools", "tools/list", "initialize", "notifications/initialized", "ping"].includes(payload.method);
}

function isPaidToolExecution(payload: JsonRpcRequestShape | null): boolean {
  if (!payload?.method || !["callTool", "tools/call"].includes(payload.method)) {
    return false;
  }

  const toolName = payload.params?.name ?? payload.params?.toolName;
  return toolName === MCP_TOOL_NAME;
}

export function withPayment402(
  handler: WorkerHandler,
  paymentRequirements: PaymentRequirementsService,
  settlementOrchestrator: SettlementOrchestrator
): WorkerHandler {
  return async (context) => {
    if ((context.env.REQUIRE_PAYMENT ?? "true") !== "true") {
      return handler(context);
    }

    if (context.request.method === "OPTIONS" || isFreeDiscoveryRequest(context.request, context.env)) {
      return handler(context);
    }

    const jsonRpcPayload = await readJsonRpcRequest(context.request);
    if (isFreeJsonRpcMethod(jsonRpcPayload) || !isPaidToolExecution(jsonRpcPayload)) {
      return handler(context);
    }

    const paymentSignature = context.request.headers.get(PAYMENT_SIGNATURE_HEADER);
    if (!paymentSignature || paymentSignature.trim().length === 0) {
      return jsonResponse(
        {
          error: "payment_required",
          message: "This MCP endpoint requires an x402 payment before execution.",
          payment: paymentRequirements.buildEnvelope()
        },
        {
          status: 402,
          headers: {
            [PAYMENT_REQUIRED_HEADER]: paymentRequirements.encodeRequiredHeader()
          }
        }
      );
    }

    const ticket = settlementOrchestrator.schedule(
      context.ctx,
      paymentSignature.trim(),
      paymentRequirements.buildRequirement(),
      new URL(context.request.url).pathname
    );

    context.payment.requestId = ticket.requestId;
    const response = await handler(context);
    response.headers.set(PAYMENT_RESPONSE_HEADER, paymentRequirements.encodePendingReceipt(ticket.requestId));
    return response;
  };
}
