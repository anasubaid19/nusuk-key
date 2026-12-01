import { beforeEach, expect, test } from "bun:test"
import { loadConfig } from "../src/server/config"
import { openDb } from "../src/server/db"
import {
  type Deps,
  handleNext,
  handleReport,
  handleSubmit,
  handleUse,
} from "../src/server/public-api"

const ORIGIN = "https://contoh.test"
const config = loadConfig({
  HMAC_SECRET: "x".repeat(32),
  ADMIN_PASSWORD: "y".repeat(12),
  SITE_ORIGIN: ORIGIN,
})
let now: number
let deps: Deps

beforeEach(() => {
  now = Date.parse("2026-12-02T03:00:00Z")
  deps = { db: openDb(":memory:"), config, now: () => now }
})

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${ORIGIN}/api`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: ORIGIN,
      "CF-Connecting-IP": "1.2.3.4",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })
}
const rows = () =>
  deps.db.query<{ n: number }, []>("SELECT count(*) AS n FROM keys").get()?.n
const submit = (input: string, extra: object = {}) =>
  handleSubmit(post({ input, ...extra }), deps)

test("submit creates, then reports duplicate, never says valid", async () => {
  const first = await submit("ng-aB3dE6gH", { name: "Ali" })
  expect(first.status).toBe(201)
  expect(await first.json()).toEqual({ status: "created", id: 1, code: "NG-aB3dE6gH" })
  expect(first.headers.get("Cache-Control")).toBe("no-store")
  const second = await submit("NG-aB3dE6gH")
  expect(second.status).toBe(200)
  expect(await second.json()).toEqual({ status: "duplicate", code: "NG-aB3dE6gH" })
})

test("submit rejects bad key and bad name", async () => {
  const badKey = await submit("halo")
  expect(badKey.status).toBe(400)
  const text = await badKey.text()
  expect(text).toContain("Format key")
  expect(text).not.toContain("valid")
  expect((await submit("NG-aaaaaaaa", { name: "www.x.com" })).status).toBe(400)
  expect(rows()).toBe(0)
})

test.each([
  ["{", 400],
  ["null", 400],
  ["[]", 400],
  ['{"input":5}', 400],
  [JSON.stringify({ input: "x".repeat(5000) }), 413],
])("malformed body %p", async (body, status) => {
  expect((await handleSubmit(post(body), deps)).status).toBe(status)
})

test("wrong content type and wrong or missing origin", async () => {
  expect(
    (await handleSubmit(post("a=1", { "Content-Type": "text/plain" }), deps)).status,
  ).toBe(415)
  expect(
    (await handleSubmit(post({}, { Origin: "https://jahat.test" }), deps)).status,
  ).toBe(403)
  expect((await handleSubmit(post({}, { Origin: "" }), deps)).status).toBe(403)
})

test("eleventh submission is limited", async () => {
  for (let i = 0; i < 10; i++) await submit("halo")
  const res = await submit("NG-aaaaaaaa")
  expect(res.status).toBe(429)
  expect(await res.json()).toEqual({ error: "Terlalu sering. Coba lagi nanti." })
})

test("honeypot pretends success without storing", async () => {
  expect((await submit("NG-aaaaaaaa", { website: "spam" })).status).toBe(201)
  expect(rows()).toBe(0)
})

test("submission closes after the period", async () => {
  now = Date.parse("2026-12-21T03:00:00Z")
  expect((await submit("NG-aaaaaaaa")).status).toBe(410)
})

test("next returns public keys and honours exclude", async () => {
  await submit("NG-aaaaaaaa")
  const res = await handleNext(post({ limit: 5 }), deps)
  expect(await res.json()).toEqual({
    keys: [{ id: 1, code: "NG-aaaaaaaa", name: null }],
    totalPublished: 1,
  })
  const none = await handleNext(post({ exclude: [1] }), deps)
  expect(await none.json()).toEqual({ keys: [], totalPublished: 1 })
  expect((await handleNext(post({ exclude: ["1"] }), deps)).status).toBe(400)
  expect((await handleNext(post({ exclude: Array(5001).fill(1) }), deps)).status).toBe(
    400,
  )
})

test("use and report", async () => {
  await submit("NG-aaaaaaaa")
  expect((await handleUse(post({}), deps, "1")).status).toBe(204)
  const first = await handleReport(post({}), deps, "1")
  expect(await first.json()).toEqual({ status: "recorded" })
  const again = await handleReport(post({}), deps, "1")
  expect(await again.json()).toEqual({ status: "already" })
  for (const id of ["abc", "-1", "99"]) {
    expect((await handleUse(post({}), deps, id)).status).toBe(404)
    expect((await handleReport(post({}), deps, id)).status).toBe(404)
  }
})

test("next honours a pinned key and rejects a malformed one", async () => {
  for (const code of ["NG-aaaaaaaa", "NG-bbbbbbbb", "NG-cccccccc"]) await submit(code)
  for (let i = 0; i < 5; i++) {
    const res = await handleNext(post({ pin: 2 }), deps)
    expect(((await res.json()) as { keys: { id: number }[] }).keys[0]?.id).toBe(2)
  }
  expect((await handleNext(post({ pin: "2" }), deps)).status).toBe(400)
})
