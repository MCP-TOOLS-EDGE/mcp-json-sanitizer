export interface ToonCompressionOptions {
  maxDepth: number;
}

export class ToonCompressionError extends Error {}

export class ToonCompressorService {
  constructor(private readonly options: ToonCompressionOptions) {}

  compressArray(input: unknown[]): string {
    const lines = input.map((item, index) => `${index}> ${this.renderValue(item, 0)}`);
    return ["toon:v1", `items=${input.length}`, ...lines].join("\n");
  }

  private renderValue(value: unknown, depth: number): string {
    if (depth > this.options.maxDepth) {
      throw new ToonCompressionError(`Maximum depth of ${this.options.maxDepth} exceeded.`);
    }

    if (value === null) {
      return "null";
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return "[]";
      }

      return `[${value.map((item) => this.renderValue(item, depth + 1)).join("; ")}]`;
    }

    switch (typeof value) {
      case "string":
        return this.renderString(value);
      case "number":
      case "bigint":
        return String(value);
      case "boolean":
        return value ? "true" : "false";
      case "object":
        return this.renderObject(value as Record<string, unknown>, depth + 1);
      default:
        return `"${String(value)}"`;
    }
  }

  private renderObject(value: Record<string, unknown>, depth: number): string {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return "()";
    }

    const fields = entries.map(([key, fieldValue]) => `${this.renderKey(key)}=${this.renderValue(fieldValue, depth)}`);
    return `(${fields.join(" ")})`;
  }

  private renderKey(key: string): string {
    return /^[A-Za-z_][A-Za-z0-9_]*$/.test(key) ? key : JSON.stringify(key);
  }

  private renderString(value: string): string {
    return /^[A-Za-z0-9_./:-]+$/.test(value) ? value : JSON.stringify(value);
  }
}
