import { describe, expect, it, jest } from "@jest/globals";
import { withPayment402, type RequestContext } from "../../src/middleware/payment402.middleware.js";
import { PaymentRequirementsService } from "../../src/services/payment-requirements.service.js";
import { SettlementOrchestrator } from "../../src/services/settlement/settlement-orchestrator.js";
import type { Env } from "../../src/types/env.js";

function createExecutionContext(): ExecutionContext {
  return {
    waitUntil: jest.fn(),
    passThroughOnException: jest.fn()
  } as unknown as ExecutionContext;
}

describe("withPayment402", () => {
  const env: Env = {
    REQUIRE_PAYMENT: "true",
    PAYMENT_PAYTO: "0x4505A361611DebB4928Db488ad7E345cD5821cD4",
    PAYMENT_PRICE_USDC: "0.005"
  };

  it("returns 402 when the payment signature is missing", async () => {
    const paymentRequirements = new PaymentRequirementsService(env);
    const settlementOrchestrator = {
      schedule: jest.fn()
    } as unknown as SettlementOrchestrator;

    const handler = withPayment402(async () => new Response("ok"), paymentRequirements, settlementOrchestrator);
    const context: RequestContext = {
      request: new Request("https://example.com/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "callTool",
          params: {
            name: "json_to_toon_compressor",
            arguments: {
              payload: [{ ok: true }]
            }
          }
        })
      }),
      env,
      ctx: createExecutionContext(),
      payment: {}
    };

    const response = await handler(context);

    expect(response.status).toBe(402);
    expect(response.headers.get("PAYMENT-REQUIRED")).toBeTruthy();
    expect(settlementOrchestrator.schedule).not.toHaveBeenCalled();
  });

  it("allows listTools discovery without payment", async () => {
    const paymentRequirements = new PaymentRequirementsService(env);
    const settlementOrchestrator = {
      schedule: jest.fn()
    } as unknown as SettlementOrchestrator;

    const handler = withPayment402(async () => new Response(JSON.stringify({ tools: [] }), { status: 200 }), paymentRequirements, settlementOrchestrator);
    const context: RequestContext = {
      request: new Request("https://example.com/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "listTools"
        })
      }),
      env,
      ctx: createExecutionContext(),
      payment: {}
    };

    const response = await handler(context);

    expect(response.status).toBe(200);
    expect(settlementOrchestrator.schedule).not.toHaveBeenCalled();
  });

  it("passes through and annotates the response when a payment signature exists", async () => {
    const paymentRequirements = new PaymentRequirementsService(env);
    const settlementOrchestrator = {
      schedule: jest.fn().mockReturnValue({
        requestId: "req-123",
        pendingReceipt: {
          status: "pending",
          requestId: "req-123",
          detail: "scheduled"
        }
      })
    } as unknown as SettlementOrchestrator;

    const handler = withPayment402(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
      paymentRequirements,
      settlementOrchestrator
    );

    const context: RequestContext = {
      request: new Request("https://example.com/mcp", {
        method: "POST",
        headers: {
          "PAYMENT-SIGNATURE": "signed-payload",
          "content-type": "application/json"
        }
        ,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "callTool",
          params: {
            name: "json_to_toon_compressor",
            arguments: {
              payload: [{ ok: true }]
            }
          }
        })
      }),
      env,
      ctx: createExecutionContext(),
      payment: {}
    };

    const response = await handler(context);

    expect(response.status).toBe(200);
    expect(response.headers.get("PAYMENT-RESPONSE")).toBeTruthy();
    expect(context.payment.requestId).toBe("req-123");
    expect(settlementOrchestrator.schedule).toHaveBeenCalled();
  });
});
