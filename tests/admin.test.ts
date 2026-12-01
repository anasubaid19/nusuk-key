import { beforeEach, expect, test } from "bun:test"
import {
  handleAdminAction,
  handleAdminList,
  handleLogin,
  handleLogout,
} from "../src/server/admin"
import { loadConfig } from "../src/server/config"
import { openDb } from "../src/server/db"
import { reportKey, submitKey } from "../src/server/keys"
import type { Deps } from "../src/server/public-api"

const ORIGIN = "https://contoh.test"
const PASSWORD = "sandi-admin-panjang"
const config = loadConfig({
  HMAC_SECRET: "x".repeat(32),
  ADMIN_PASSWORD: PASSWORD,
  SITE_ORIGIN: ORIGIN,
})
let now: number
let deps: Deps

beforeEach(() => {
  now = 1_000_000
  deps = { db: openDb(":memory:"), config, now: () => now }
  submitKey(deps.db, "NG-aaaaaaaa", null, now)
})

function req(method: string, body?: unknown, cookie = "", origin = ORIGIN, query = "") {
  return new Request(`${ORIGIN}/api/admin${query}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      Cookie: cookie,
      "CF-Connecting-IP": "9.9.9.9",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}
const login = (password = PASSWORD) => handleLogin(req("POST", { password }), deps)
async function cookie(): Promise<string> {
  return (await login()).headers.get("Set-Cookie")?.split(";")[0] ?? ""
}
const list = (c: string, query = "") =>
  handleAdminList(req("GET", undefined, c, ORIGIN, query), deps)
const act = (c: string, action: string, id = "1", origin = ORIGIN) =>
  handleAdminAction(req("POST", { action }, c, origin), deps, id)
const row = () =>
  deps.db
    .query<{ status: string; report_count: number }, []>(
      "SELECT status, report_count FROM keys WHERE id = 1",
    )
    .get()

test("login sets a hardened cookie and stores only its hash", async () => {
  const header = (await login()).headers.get("Set-Cookie") ?? ""
  for (const part of [
    "nk_admin=",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Path=/",
    "Max-Age=43200",
  ]) {
    expect(header).toContain(part)
  }
  const token = header.match(/nk_admin=([^;]+)/)?.[1] ?? ""
  const stored = deps.db
    .query<{ token_hash: string }, []>("SELECT token_hash FROM admin_sessions")
    .get()
  expect(stored?.token_hash).not.toBe(token)
})

test("wrong password, then rate limit even for the right one", async () => {
  for (let i = 0; i < 5; i++) expect((await login("salah")).status).toBe(401)
  expect((await login()).status).toBe(429)
})

test("no, fake or expired cookie is refused", async () => {
  expect((await list("")).status).toBe(401)
  expect((await list("nk_admin=palsu")).status).toBe(401)
  expect((await act("", "hide")).status).toBe(401)
  const c = await cookie()
  now += 43_200_001
  expect((await list(c)).status).toBe(401)
})

test("actions from another origin are refused", async () => {
  expect((await act(await cookie(), "hide", "1", "https://jahat.test")).status).toBe(403)
  expect(row()?.status).toBe("published")
})

test("hide, restore and remove", async () => {
  const c = await cookie()
  reportKey(deps.db, 1, "v1", now)
  expect((await act(c, "hide")).status).toBe(200)
  expect(row()?.status).toBe("hidden")
  await act(c, "restore")
  expect(row()).toEqual({ status: "published", report_count: 0 })
  expect(reportKey(deps.db, 1, "v1", now)).toBe("recorded")
  await act(c, "remove")
  expect(row()?.status).toBe("removed")
  expect((await act(c, "ledakkan")).status).toBe(400)
  expect((await act(c, "hide", "99")).status).toBe(404)
})

test("list searches literally and filters by status", async () => {
  const c = await cookie()
  const all = (await (await list(c)).json()) as {
    total: number
    keys: { code: string }[]
  }
  expect(all.total).toBe(1)
  expect(all.keys[0]?.code).toBe("NG-aaaaaaaa")
  const percent = (await (await list(c, "?q=%25")).json()) as { total: number }
  expect(percent.total).toBe(0)
  const hidden = (await (await list(c, "?status=hidden")).json()) as { total: number }
  expect(hidden.total).toBe(0)
})

test("logout invalidates the cookie", async () => {
  const c = await cookie()
  expect((await handleLogout(req("POST", {}, c), deps)).status).toBe(204)
  expect((await list(c)).status).toBe(401)
})
