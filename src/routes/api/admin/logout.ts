import { createFileRoute } from "@tanstack/react-router"
import { handleLogout } from "../../../server/admin"
import { getDeps } from "../../../server/deps"

export const Route = createFileRoute("/api/admin/logout")({
  server: {
    handlers: {
      POST: ({ request }) => handleLogout(request, getDeps()),
    },
  },
})
