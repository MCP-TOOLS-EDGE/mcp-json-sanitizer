import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { Env } from "../types/env.js";
import { JsonSanitizerError, JsonSanitizerService } from "../services/json-sanitizer.service.js";

const TOOL_NAME = "json_sanitizer";
const TOOL_DESCRIPTION =
  "Repairs almost-JSON strings into valid JSON by applying deterministic cleanup steps such as stripping code fences, quoting bare keys, removing trailing commas, normalizing quotes, and closing unbalanced objects or arrays.";

export const MCP_TOOL_MANIFEST = [
  {
    name: TOOL_NAME,
    description: TOOL_DESCRIPTION
  }
] as const;

export function createMcpServer(env: Env): McpServer {
  const server = new McpServer({
    name: "mcp-json-sanitizer",
    version: "0.1.0"
  });

  const sanitizer = new JsonSanitizerService();

  server.tool(
    TOOL_NAME,
    TOOL_DESCRIPTION,
    {
      input: z
        .string()
        .min(1)
        .describe("A string that should contain JSON, even if malformed due to trailing commas, missing quotes, or other small syntax errors."),
      pretty: z
        .boolean()
        .optional()
        .describe("Whether to pretty-print the repaired JSON. Defaults to true.")
    },
    async ({ input, pretty = true }) => {
      try {
        const result = sanitizer.sanitize(input);
        const text = pretty ? result.sanitizedJson : JSON.stringify(result.parsed);

        return {
          content: [
            {
              type: "text",
              text
            }
          ],
          structuredContent: {
            sanitizedJson: text,
            appliedFixes: result.appliedFixes,
            parsed: result.parsed
          }
        };
      } catch (error) {
        if (error instanceof JsonSanitizerError) {
          return {
            content: [
              {
                type: "text",
                text: error.message
              }
            ],
            isError: true
          };
        }

        throw error;
      }
    }
  );

  return server;
}

export { TOOL_NAME };
