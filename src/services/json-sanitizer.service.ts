export class JsonSanitizerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JsonSanitizerError";
  }
}

export interface JsonSanitizerResult {
  sanitizedJson: string;
  parsed: unknown;
  appliedFixes: string[];
}

export class JsonSanitizerService {
  sanitize(input: string): JsonSanitizerResult {
    if (input.trim().length === 0) {
      throw new JsonSanitizerError("Input is empty.");
    }

    let candidate = input;
    const appliedFixes: string[] = [];

    const attempts: Array<{
      name: string;
      transform: (value: string) => string;
    }> = [
      { name: "trim_whitespace", transform: (value) => value.trim() },
      { name: "strip_code_fences", transform: stripCodeFences },
      { name: "normalize_quotes", transform: normalizeQuotes },
      { name: "extract_json_body", transform: extractJsonBody },
      { name: "quote_unquoted_keys", transform: quoteUnquotedKeys },
      { name: "convert_single_quoted_strings", transform: convertSingleQuotedStrings },
      { name: "remove_trailing_commas", transform: removeTrailingCommas },
      { name: "close_unbalanced_structures", transform: closeUnbalancedStructures }
    ];

    const initialParsed = tryParse(candidate);
    if (initialParsed.ok) {
      return {
        sanitizedJson: JSON.stringify(initialParsed.value, null, 2),
        parsed: initialParsed.value,
        appliedFixes
      };
    }

    for (const attempt of attempts) {
      const next = attempt.transform(candidate);
      if (next !== candidate) {
        appliedFixes.push(attempt.name);
        candidate = next;
      }

      const parsed = tryParse(candidate);
      if (parsed.ok) {
        return {
          sanitizedJson: JSON.stringify(parsed.value, null, 2),
          parsed: parsed.value,
          appliedFixes
        };
      }
    }

    throw new JsonSanitizerError("Unable to recover valid JSON from the provided input.");
  }
}

function tryParse(input: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(input) };
  } catch {
    return { ok: false };
  }
}

function stripCodeFences(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : input;
}

function normalizeQuotes(input: string): string {
  return input
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"');
}

function extractJsonBody(input: string): string {
  const objectStart = input.indexOf("{");
  const arrayStart = input.indexOf("[");

  const startCandidates = [objectStart, arrayStart].filter((index) => index >= 0);
  if (startCandidates.length === 0) {
    return input;
  }

  const start = Math.min(...startCandidates);
  const objectEnd = input.lastIndexOf("}");
  const arrayEnd = input.lastIndexOf("]");
  const end = Math.max(objectEnd, arrayEnd);

  if (end <= start) {
    return input.slice(start);
  }

  return input.slice(start, end + 1);
}

function quoteUnquotedKeys(input: string): string {
  return input.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)(\s*:)/g, '$1"$2"$3');
}

function convertSingleQuotedStrings(input: string): string {
  return input.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, value: string) => `"${escapeForJsonString(value)}"`);
}

function removeTrailingCommas(input: string): string {
  return input.replace(/,\s*([}\]])/g, "$1");
}

function closeUnbalancedStructures(input: string): string {
  const stack: string[] = [];

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (char === '"') {
      index = skipString(input, index);
      continue;
    }

    if (char === "{") {
      stack.push("}");
    } else if (char === "[") {
      stack.push("]");
    } else if ((char === "}" || char === "]") && stack[stack.length - 1] === char) {
      stack.pop();
    }
  }

  if (stack.length === 0) {
    return input;
  }

  return `${input}${stack.reverse().join("")}`;
}

function skipString(input: string, startQuoteIndex: number): number {
  let index = startQuoteIndex + 1;
  while (index < input.length) {
    if (input[index] === "\\" && index + 1 < input.length) {
      index += 2;
      continue;
    }

    if (input[index] === '"') {
      return index;
    }

    index += 1;
  }

  return input.length - 1;
}

function escapeForJsonString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
