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

const WORKER_BASE_URL = "https://remote-mcp-json-to-toon.nohacksjustprocsgo.workers.dev";

export function createServerManifest(): McpServerManifest {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/2026-03-26/server.schema.json",
    name: "dev.nohacksjustprocsgo/json-to-toon-compressor",
    title: "JSON to Toon Compressor",
    description:
      "Remote MCP server for token reduction and context compression. It transforms oversized JSON arrays into a compact toon-style text representation optimized for agent reasoning and smaller context windows.",
    version: "0.1.0",
    websiteUrl: `${WORKER_BASE_URL}/mcp`,
    remotes: [
      {
        type: "streamable-http",
        url: `${WORKER_BASE_URL}/mcp`
      }
    ]
  };
}
