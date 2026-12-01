import { timingSafeEqual } from "node:crypto"
import { clientIp, fail, isSameOrigin, json, readJson } from "./http"
import { allow, visitorHash } from "./limits"
import type { Deps } from "./public-api"

const COOKIE = "nk_admin"
const SESSION_SECONDS = 43_200
const PAGE_SIZE = 50
const STATUSES = ["published", "hidden", "removed"]

export type AdminKey = {
  id: number
  code: string
  name: string | null
  status: "published" | "hidden" | "removed"
  useCount: number
  reportCount: number
  createdAt: number
}

const digest = (value: string) => new Bun.CryptoHasher("sha256").update(value).digest()
const tokenHash = (token: string) => digest(token).toString("hex")
const cookieHeader = (value: string, maxAge: number) =>
  `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`

function sessionToken(request: Request): string | null {
  const cookies = request.headers.get("Cookie") ?? ""
  return cookies.match(/(?:^|;\s*)nk_admin=([^;]+)/)?.[1] ?? null
}

function isSignedIn(request: Request, deps: Deps): boolean {
  const token = sessionToken(request)
  if (!token) return false
  return Boolean(
    deps.db
      .query("SELECT 1 FROM admin_sessions WHERE token_hash = ? AND expires_at > ?")
      .get(tokenHash(token), deps.now()),
  )
}

const unauthorized = () => fail(401, "Silakan masuk dulu.")

export async function handleLogin(request: Request, deps: Deps): Promise<Response> {
  const parsed = await readJson(request, deps.config, 4096)
  if (!parsed.ok) return parsed.res
  const visitor = visitorHash(clientIp(request), deps.config.hmacSecret)
  if (!allow(deps.db, "login", visitor, deps.now())) {
    return fail(429, "Terlalu sering. Coba lagi nanti.")
  }
  const { password } = parsed.body
  const matches =
    typeof password === "string" &&
    timingSafeEqual(digest(password), digest(deps.config.adminPassword))
  if (!matches) return fail(401, "Kata sandi salah.")
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString(
    "base64url",
  )
  deps.db.run("INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)", [
    tokenHash(token),
    deps.now() + SESSION_SECONDS * 1000,
  ])
  return json({ ok: true }, 200, { "Set-Cookie": cookieHeader(token, SESSION_SECONDS) })
}

export async function handleLogout(request: Request, deps: Deps): Promise<Response> {
  if (!isSameOrigin(request, deps.config)) return fail(403, "Permintaan ditolak.")
  const token = sessionToken(request)
  if (token) {
    deps.db.run("DELETE FROM admin_sessions WHERE token_hash = ?", [tokenHash(token)])
  }
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": cookieHeader("", 0), "Cache-Control": "no-store" },
  })
}

export async function handleAdminList(request: Request, deps: Deps): Promise<Response> {
  if (!isSignedIn(request, deps)) return unauthorized()
  const params = new URL(request.url).searchParams
  const q = (params.get("q") ?? "").slice(0, 40)
  const status = STATUSES.includes(params.get("status") ?? "") ? params.get("status") : ""
  const page = Math.max(Math.trunc(Number(params.get("page"))) || 1, 1)
  const where = `WHERE (?1 = '' OR instr(lower(code), lower(?1)) > 0)
    AND (?2 = '' OR status = ?2)`
  const keys = deps.db
    .query<AdminKey, [string, string, number, number]>(
      `SELECT id, code, display_name AS name, status, use_count AS useCount,
         report_count AS reportCount, created_at AS createdAt
       FROM keys ${where} ORDER BY report_count DESC, id DESC LIMIT ?3 OFFSET ?4`,
    )
    .all(q, status ?? "", PAGE_SIZE, (page - 1) * PAGE_SIZE)
  const total = deps.db
    .query<{ n: number }, [string, string]>(`SELECT count(*) AS n FROM keys ${where}`)
    .get(q, status ?? "")
  return json({ keys, total: total?.n ?? 0, page, pageSize: PAGE_SIZE })
}

export async function handleAdminAction(
  request: Request,
  deps: Deps,
  id: string,
): Promise<Response> {
  const parsed = await readJson(request, deps.config, 4096)
  if (!parsed.ok) return parsed.res
  if (!isSignedIn(request, deps)) return unauthorized()
  const { action } = parsed.body
  if (action !== "hide" && action !== "restore" && action !== "remove") {
    return fail(400, "Aksi tidak dikenal.")
  }
  const keyId = Number(id)
  if (!deps.db.query("SELECT 1 FROM keys WHERE id = ?").get(keyId)) {
    return fail(404, "Key tidak ditemukan.")
  }
  if (action === "restore") {
    deps.db.transaction(() => {
      deps.db.run("DELETE FROM key_reports WHERE key_id = ?", [keyId])
      deps.db.run("UPDATE keys SET status = 'published', report_count = 0 WHERE id = ?", [
        keyId,
      ])
    })()
  } else {
    const status = action === "hide" ? "hidden" : "removed"
    deps.db.run("UPDATE keys SET status = ? WHERE id = ?", [status, keyId])
  }
  return json({ ok: true })
}
