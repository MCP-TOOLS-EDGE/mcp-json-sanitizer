import { describe, expect, it } from "@jest/globals";
import { ToonCompressionError, ToonCompressorService } from "../../src/services/toon-compressor.service.js";

describe("ToonCompressorService", () => {
  it("compresses a JSON array into toon text", () => {
    const service = new ToonCompressorService({ maxDepth: 6 });

    const result = service.compressArray([
      {
        id: 7,
        slug: "alpha",
        flags: [true, false],
        meta: {
          region: "eu-west",
          score: 9.3
        }
      }
    ]);

    expect(result).toContain("toon:v1");
    expect(result).toContain("0> (id=7 slug=alpha flags=[true; false] meta=(region=eu-west score=9.3))");
  });

  it("fails fast when max depth is exceeded", () => {
    const service = new ToonCompressorService({ maxDepth: 1 });

    expect(() =>
      service.compressArray([
        {
          nested: {
            deeper: {
              value: 1
            }
          }
        }
      ])
    ).toThrow(ToonCompressionError);
  });
});
