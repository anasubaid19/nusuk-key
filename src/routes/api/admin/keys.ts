import { createFileRoute } from "@tanstack/react-router"
import { handleAdminList } from "../../../server/admin"
import { getDeps } from "../../../server/deps"

export const Route = createFileRoute("/api/admin/keys")({
  server: {
    handlers: {
      GET: ({ request }) => handleAdminList(request, getDeps()),
    },
  },
})
