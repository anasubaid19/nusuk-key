import { createFileRoute } from "@tanstack/react-router"
import { handleLogin } from "../../../server/admin"
import { getDeps } from "../../../server/deps"

export const Route = createFileRoute("/api/admin/login")({
  server: {
    handlers: {
      POST: ({ request }) => handleLogin(request, getDeps()),
    },
  },
})
