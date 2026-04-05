import { describe, expect, it } from "@jest/globals";
import { JsonSanitizerError, JsonSanitizerService } from "../../src/services/json-sanitizer.service.js";

describe("JsonSanitizerService", () => {
  it("repairs common JSON formatting issues", () => {
    const service = new JsonSanitizerService();

    const result = service.sanitize("```json\n{foo: 'bar', items: [1,2,], meta: {enabled: true,}\n```");

    expect(result.sanitizedJson).toBe('{\n  "foo": "bar",\n  "items": [\n    1,\n    2\n  ],\n  "meta": {\n    "enabled": true\n  }\n}');
    expect(result.appliedFixes).toContain("strip_code_fences");
    expect(result.appliedFixes).toContain("quote_unquoted_keys");
    expect(result.appliedFixes).toContain("remove_trailing_commas");
    expect(result.appliedFixes).toContain("close_unbalanced_structures");
  });

  it("throws when recovery is not possible", () => {
    const service = new JsonSanitizerService();

    expect(() => service.sanitize("totally not json")).toThrow(JsonSanitizerError);
  });
});
