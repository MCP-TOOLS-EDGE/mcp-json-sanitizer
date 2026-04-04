import { createMcpHandler } from "agents/mcp";
import type { Env } from "../types/env.js";
import { createMcpServer } from "../registry/mcp.registry.js";

export async function mcpController(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const server = createMcpServer(env);
  return createMcpHandler(server, {
    route: env.MCP_ROUTE ?? "/mcp",
    enableJsonResponse: true,
    corsOptions: {
      origin: "*",
      methods: "GET, POST, OPTIONS",
      headers: "Content-Type, PAYMENT-SIGNATURE",
      exposeHeaders: "PAYMENT-REQUIRED, PAYMENT-RESPONSE",
      maxAge: 86400
    }
  })(request, env, ctx);
}
