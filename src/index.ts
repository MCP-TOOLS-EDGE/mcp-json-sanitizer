import { healthController } from "./controllers/health.controller.js";
import { manifestController } from "./controllers/manifest.controller.js";
import { mcpController } from "./controllers/mcp.controller.js";
import { withPayment402, type RequestContext } from "./middleware/payment402.middleware.js";
import { PaymentRequirementsService } from "./services/payment-requirements.service.js";
import { createSettlementClient } from "./services/settlement/facilitator-client.js";
import { SettlementOrchestrator } from "./services/settlement/settlement-orchestrator.js";
import type { Env } from "./types/env.js";

function createMcpRouteHandler(env: Env) {
  const paymentRequirements = new PaymentRequirementsService(env);
  const settlementOrchestrator = new SettlementOrchestrator(createSettlementClient(env));

  return withPayment402(
    async ({ request, env: requestEnv, ctx }: RequestContext) => mcpController(request, requestEnv, ctx),
    paymentRequirements,
    settlementOrchestrator
  );
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return healthController();
    }

    if (request.method === "GET" && url.pathname === "/.well-known/mcp/server.json") {
      return manifestController(request, env);
    }

    if (url.pathname === (env.MCP_ROUTE ?? "/mcp")) {
      const handler = createMcpRouteHandler(env);
      return handler({
        request,
        env,
        ctx,
        payment: {}
      });
    }

    return new Response("Not Found", { status: 404 });
  }
} satisfies ExportedHandler<Env>;
