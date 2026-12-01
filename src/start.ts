import { createMiddleware, createStart } from "@tanstack/react-start"
import { securityHeaders } from "./server/http"

const security = createMiddleware().server(async ({ next }) => {
  const nonce = crypto.randomUUID().replaceAll("-", "")
  const result = await next({ context: { nonce } })
  // Dev server Vite menyisipkan skrip inline sendiri, jadi header hanya untuk produksi.
  if (import.meta.env.PROD) {
    for (const [name, value] of Object.entries(securityHeaders(nonce))) {
      result.response.headers.set(name, value)
    }
  }
  return result
})

export const startInstance = createStart(() => ({
  requestMiddleware: [security],
}))
