import { createFileRoute } from "@tanstack/react-router"
import { getDeps } from "../../server/deps"
import { handleNext } from "../../server/public-api"

export const Route = createFileRoute("/api/keys/next")({
  server: {
    handlers: {
      POST: ({ request }) => handleNext(request, getDeps()),
    },
  },
})
