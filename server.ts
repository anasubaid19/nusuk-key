import { join, normalize, sep } from "node:path"
import { getContext } from "./src/server/db"
import {
  backupDir,
  isRetentionOver,
  runBackup,
  runCleanup,
} from "./src/server/maintenance"

const CLIENT_DIR = join(import.meta.dir, "dist/client")
const SERVER_ENTRY = join(import.meta.dir, "dist/server/server.js")

type StartHandler = { fetch: (request: Request) => Response | Promise<Response> }

const { db, config } = getContext()
const { default: handler } = (await import(SERVER_ENTRY)) as { default: StartHandler }

async function staticResponse(pathname: string): Promise<Response | null> {
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }
  const path = normalize(join(CLIENT_DIR, decoded))
  if (!path.startsWith(CLIENT_DIR + sep)) return null
  const file = Bun.file(path)
  if (!(await file.exists())) return null
  const cache = pathname.startsWith("/assets/")
    ? "public, max-age=31536000, immutable"
    : "public, max-age=3600"
  return new Response(file, {
    headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" },
  })
}

function safely(label: string, task: () => unknown): void {
  try {
    task()
  } catch (error) {
    console.error(`${label} gagal:`, error)
  }
}

const cleanup = () => safely("pembersihan", () => runCleanup(db, config, Date.now()))
const backup = () =>
  safely("backup", () => {
    if (!isRetentionOver(config, Date.now())) {
      runBackup(db, backupDir(config), Date.now())
    }
  })
cleanup()
backup()
setInterval(cleanup, 3_600_000)
setInterval(backup, 86_400_000)

Bun.serve({
  port: config.port,
  maxRequestBodySize: 128 * 1024,
  async fetch(request) {
    const { pathname } = new URL(request.url)
    return (await staticResponse(pathname)) ?? handler.fetch(request)
  },
})

process.stdout.write(`server siap di port ${config.port}\n`)
