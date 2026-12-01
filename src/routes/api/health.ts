import { createFileRoute } from "@tanstack/react-router"
import { getContext } from "../../server/db"

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: () => {
        getContext().db.query("SELECT 1").get()
        return Response.json({ ok: true })
      },
    },
  },
})
