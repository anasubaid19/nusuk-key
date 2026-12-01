import { expect, test } from "bun:test"
import { loadConfig } from "../src/server/config"
import { openDb } from "../src/server/db"

const env = {
  HMAC_SECRET: "x".repeat(32),
  ADMIN_PASSWORD: "y".repeat(12),
  SITE_ORIGIN: "https://contoh.test",
}

const insert = (db: ReturnType<typeof openDb>, code: string) =>
  db.run("INSERT INTO keys (code, status, created_at) VALUES (?, 'published', 1)", [code])

test("openDb creates the five tables", () => {
  const rows = openDb(":memory:")
    .query<{ name: string }, []>("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map((r) => r.name)
  for (const t of ["keys", "key_reports", "key_uses", "rate_hits", "admin_sessions"]) {
    expect(rows).toContain(t)
  }
})

test("codes are unique and case-sensitive", () => {
  const db = openDb(":memory:")
  insert(db, "NG-abcdefgh")
  expect(() => insert(db, "NG-abcdefgh")).toThrow()
  expect(() => insert(db, "NG-ABCDEFGH")).not.toThrow()
})

test("loadConfig applies defaults", () => {
  const c = loadConfig(env)
  expect(c.databasePath).toBe("./data/app.db")
  expect(c.challengeStart).toBe("2026-11-01")
  expect(c.challengeEnd).toBe("2026-12-20")
  expect(c.nusukOpenEnabled).toBe(true)
  expect(c.port).toBe(3000)
})

test("loadConfig rejects weak or missing settings", () => {
  expect(() => loadConfig({ ...env, HMAC_SECRET: "pendek" })).toThrow("HMAC_SECRET")
  expect(() => loadConfig({ ...env, ADMIN_PASSWORD: "pendek" })).toThrow("ADMIN_PASSWORD")
  expect(() => loadConfig({ ...env, SITE_ORIGIN: "" })).toThrow("SITE_ORIGIN")
  expect(() => loadConfig({ ...env, CHALLENGE_END: "besok" })).toThrow("CHALLENGE_END")
})
