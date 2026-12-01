import { Database } from "bun:sqlite"
import { expect, test } from "bun:test"
import { existsSync, mkdtempSync, readdirSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { loadConfig } from "../src/server/config"
import { openDb } from "../src/server/db"
import { submitKey } from "../src/server/keys"
import { runBackup, runCleanup } from "../src/server/maintenance"

const DAY = 86_400_000
const NOW = Date.parse("2026-12-10T00:00:00Z")

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "nk-"))
  const config = loadConfig({
    HMAC_SECRET: "x".repeat(32),
    ADMIN_PASSWORD: "y".repeat(12),
    SITE_ORIGIN: "https://contoh.test",
    DATABASE_PATH: join(dir, "app.db"),
  })
  const db = openDb(config.databasePath)
  submitKey(db, "NG-aaaaaaaa", null, NOW)
  return { db, config, backups: join(dir, "backups") }
}

const count = (db: Database, table: string) =>
  db.query<{ n: number }, []>(`SELECT count(*) AS n FROM ${table}`).get()?.n

test("cleanup removes expired rows only", () => {
  const { db, config } = setup()
  db.run("UPDATE keys SET report_count = 2")
  for (const [hash, age] of [
    ["old", 8],
    ["new", 6],
  ] as const) {
    const at = NOW - age * DAY
    db.run(
      "INSERT INTO key_reports (key_id, visitor_hash, created_at) VALUES (1, ?, ?)",
      [hash, at],
    )
    db.run("INSERT INTO key_uses (key_id, visitor_hash, day) VALUES (1, ?, ?)", [
      hash,
      new Date(at).toISOString().slice(0, 10),
    ])
  }
  db.run("INSERT INTO rate_hits VALUES ('submit', 'v', ?)", [NOW - 2 * 3_600_000])
  db.run("INSERT INTO admin_sessions VALUES ('t', ?)", [NOW - 1])
  runCleanup(db, config, NOW)
  expect(count(db, "key_reports")).toBe(1)
  expect(count(db, "key_uses")).toBe(1)
  expect(count(db, "rate_hits")).toBe(0)
  expect(count(db, "admin_sessions")).toBe(0)
  expect(db.query<{ n: number }, []>("SELECT report_count AS n FROM keys").get()?.n).toBe(
    2,
  )
})

test("thirty days after the period, keys and backups are erased", () => {
  const { db, config, backups } = setup()
  const file = runBackup(db, backups, NOW)
  runCleanup(db, config, Date.parse("2027-01-20T00:00:00Z"))
  expect(count(db, "keys")).toBe(0)
  expect(existsSync(file)).toBe(false)
})

test("backup keeps seven readable copies", () => {
  const { db, backups } = setup()
  let last = ""
  for (let i = 0; i < 9; i++) last = runBackup(db, backups, NOW + i * DAY)
  expect(readdirSync(backups)).toHaveLength(7)
  const copy = new Database(last, { readonly: true })
  expect(count(copy, "keys")).toBe(1)
})

test("backups carry no visitor hashes", () => {
  const { db, backups } = setup()
  db.run("INSERT INTO key_reports (key_id, visitor_hash, created_at) VALUES (1, 'h', 1)")
  db.run("INSERT INTO key_uses (key_id, visitor_hash, day) VALUES (1, 'h', '2026-12-10')")
  db.run("INSERT INTO rate_hits VALUES ('submit', 'h', 1)")
  db.run("INSERT INTO admin_sessions VALUES ('t', 1)")
  const copy = new Database(runBackup(db, backups, NOW), { readonly: true })
  for (const table of ["key_reports", "key_uses", "rate_hits", "admin_sessions"]) {
    expect(count(copy, table)).toBe(0)
  }
  expect(count(copy, "keys")).toBe(1)
  expect(count(db, "key_uses")).toBe(1)
})
