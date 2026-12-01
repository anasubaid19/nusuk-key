import { createFileRoute } from "@tanstack/react-router"
import { getDeps } from "../../server/deps"
import { handleUse } from "../../server/public-api"

export const Route = createFileRoute("/api/keys/$id/use")({
  server: {
    handlers: {
      POST: ({ request, params }) => handleUse(request, getDeps(), params.id),
    },
  },
})
