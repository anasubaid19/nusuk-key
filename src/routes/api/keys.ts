import { createFileRoute } from "@tanstack/react-router"
import { getDeps } from "../../server/deps"
import { handleSubmit } from "../../server/public-api"

export const Route = createFileRoute("/api/keys")({
  server: {
    handlers: {
      POST: ({ request }) => handleSubmit(request, getDeps()),
    },
  },
})
