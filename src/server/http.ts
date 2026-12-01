import type { Config } from "./config"

export function json(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  const merged = new Headers(headers)
  merged.set("Cache-Control", "no-store")
  return Response.json(body, { status, headers: merged })
}

export function fail(status: number, error: string): Response {
  return json({ error }, status)
}

export function noContent(): Response {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
}

/** Hanya bisa dipercaya karena aplikasi dijangkau lewat Cloudflare Tunnel saja. */
export function clientIp(request: Request): string {
  return request.headers.get("CF-Connecting-IP") || "unknown"
}

export function isSameOrigin(request: Request, config: Config): boolean {
  return request.headers.get("Origin") === config.siteOrigin
}

async function readLimited(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return ""
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of request.body) {
    size += chunk.byteLength
    if (size > maxBytes) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString("utf8")
}

export async function readJson(
  request: Request,
  config: Config,
  maxBytes: number,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; res: Response }> {
  const reject = (status: number, error: string) =>
    ({ ok: false, res: fail(status, error) }) as const
  if (!isSameOrigin(request, config)) return reject(403, "Permintaan ditolak.")
  const type = request.headers.get("Content-Type") ?? ""
  if (!type.toLowerCase().startsWith("application/json")) {
    return reject(415, "Format permintaan tidak didukung.")
  }
  const text = await readLimited(request, maxBytes)
  if (text === null) return reject(413, "Isian terlalu besar.")
  try {
    const body: unknown = JSON.parse(text)
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return { ok: true, body: body as Record<string, unknown> }
    }
  } catch {
    return reject(400, "Isian tidak terbaca.")
  }
  return reject(400, "Isian tidak terbaca.")
}

export function securityHeaders(nonce: string): Record<string, string> {
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ")
  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Strict-Transport-Security": "max-age=31536000",
  }
}
