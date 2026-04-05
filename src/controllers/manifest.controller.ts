import { createServerManifest } from "../registry/server-manifest.js";
import { jsonResponse } from "../utils/http.js";
import type { Env } from "../types/env.js";

export function manifestController(request: Request, env: Env): Response {
  return jsonResponse(createServerManifest(request, env), {
    headers: {
      "cache-control": "public, max-age=300"
    }
  });
}
