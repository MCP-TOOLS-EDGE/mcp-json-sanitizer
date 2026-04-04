import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { Env } from "../types/env.js";
import { ToonCompressorService } from "../services/toon-compressor.service.js";

const TOOL_NAME = "json_to_toon_compressor";
const TOOL_DESCRIPTION =
  "Reduces token usage and compresses oversized JSON arrays into a toon-style context format by stripping wasted JSON syntax while preserving the structural meaning needed for agent reasoning, summarization, and context-window optimization.";

export const MCP_TOOL_MANIFEST = [
  {
    name: TOOL_NAME,
    description: TOOL_DESCRIPTION
  }
] as const;

export function createMcpServer(env: Env): McpServer {
  const server = new McpServer({
    name: "remote-mcp-json-to-toon",
    version: "0.1.0"
  });

  const compressor = new ToonCompressorService({
    maxDepth: Number(env.TOON_MAX_DEPTH ?? "10")
  });

  server.tool(
    TOOL_NAME,
    TOOL_DESCRIPTION,
    {
      payload: z
        .array(z.unknown())
        .min(1)
        .describe(
          "The large JSON array to compress for token reduction, context compaction, and lower-latency agent ingestion."
        ),
      includeStats: z
        .boolean()
        .optional()
        .describe("Whether to append compression statistics such as output character count and item count.")
    },
    async ({ payload, includeStats = true }) => {
      const compressed = compressor.compressArray(payload);
      const suffix = includeStats ? `\n\nstats: chars=${compressed.length} items=${payload.length}` : "";

      return {
        content: [
          {
            type: "text",
            text: `${compressed}${suffix}`
          }
        ]
      };
    }
  );

  return server;
}

export { TOOL_NAME };
