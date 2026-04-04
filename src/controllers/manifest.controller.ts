import { createServerManifest } from "../registry/server-manifest.js";
import { jsonResponse } from "../utils/http.js";

export function manifestController(): Response {
  return jsonResponse(createServerManifest(), {
    headers: {
      "cache-control": "public, max-age=300"
    }
  });
}
