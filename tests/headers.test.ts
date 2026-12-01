import { expect, test } from "bun:test"
import { securityHeaders } from "../src/server/http"

test("security headers carry the nonce and forbid inline scripts", () => {
  const headers = securityHeaders("abc123")
  const csp = headers["Content-Security-Policy"] ?? ""
  const scripts = csp.split(";").find((d) => d.trim().startsWith("script-src")) ?? ""
  expect(scripts).toContain("'nonce-abc123'")
  expect(scripts).not.toContain("unsafe-inline")
  for (const directive of [
    "default-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "form-action 'self'",
    "base-uri 'self'",
  ]) {
    expect(csp).toContain(directive)
  }
  expect(headers["X-Content-Type-Options"]).toBe("nosniff")
  expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin")
  expect(headers["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=()")
  expect(headers["Strict-Transport-Security"]).toBe("max-age=31536000")
})
