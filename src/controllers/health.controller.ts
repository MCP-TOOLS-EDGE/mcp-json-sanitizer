import { jsonResponse } from "../utils/http.js";

export function healthController(): Response {
  return jsonResponse({
    ok: true,
    service: "remote-mcp-json-to-toon",
    transport: "streamable-http"
  });
}
