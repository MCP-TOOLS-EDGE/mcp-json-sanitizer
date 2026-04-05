import type { Env } from "../types/env.js";

export interface McpServerManifest {
  $schema: string;
  name: string;
  description: string;
  version: string;
  title: string;
  websiteUrl: string;
  remotes: Array<{
    type: "streamable-http";
    url: string;
  }>;
}

function resolveBaseUrl(request: Request, env: Env): string {
  return (env.PUBLIC_BASE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
}

export function createServerManifest(request: Request, env: Env): McpServerManifest {
  const workerBaseUrl = resolveBaseUrl(request, env);

  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/2026-03-26/server.schema.json",
    name: "dev.nohacksjustprocsgo/mcp-json-sanitizer",
    title: "JSON Sanitizer",
    description:
      "Remote MCP server that repairs malformed JSON strings into valid JSON using deterministic cleanup rules designed for LLM-generated output.",
    version: "0.1.0",
    websiteUrl: `${workerBaseUrl}/mcp`,
    remotes: [
      {
        type: "streamable-http",
        url: `${workerBaseUrl}/mcp`
      }
    ]
  };
}
