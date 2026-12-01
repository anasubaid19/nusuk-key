import { createFileRoute } from "@tanstack/react-router"
import { getDeps } from "../../server/deps"
import { handleReport } from "../../server/public-api"

export const Route = createFileRoute("/api/keys/$id/report")({
  server: {
    handlers: {
      POST: ({ request, params }) => handleReport(request, getDeps(), params.id),
    },
  },
})
