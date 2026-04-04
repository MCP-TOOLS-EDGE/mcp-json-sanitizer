export function toBase64Json(value: unknown): string {
  const json = JSON.stringify(value);
  if (typeof btoa === "function") {
    return btoa(json);
  }

  return Buffer.from(json, "utf8").toString("base64");
}
