import { describe, expect, it } from "@jest/globals";
import { MCP_TOOL_MANIFEST, TOOL_NAME } from "../../src/registry/mcp.registry.js";

describe("MCP tool manifest", () => {
  it("exports the expected MCP tool name", () => {
    expect(MCP_TOOL_MANIFEST.some((tool) => tool.name === TOOL_NAME)).toBe(true);
  });
});
