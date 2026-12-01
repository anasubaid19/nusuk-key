import { createFileRoute } from "@tanstack/react-router"
import { handleAdminAction } from "../../../server/admin"
import { getDeps } from "../../../server/deps"

export const Route = createFileRoute("/api/admin/keys/$id")({
  server: {
    handlers: {
      POST: ({ request, params }) => handleAdminAction(request, getDeps(), params.id),
    },
  },
})
