import { beforeEach, expect, test } from "bun:test"
import { openDb } from "../src/server/db"
import { nextKeys, recordUse, reportKey, submitKey } from "../src/server/keys"

const NOW = Date.parse("2026-12-02T03:00:00Z")
const DAY = 86_400_000
let db: ReturnType<typeof openDb>

beforeEach(() => {
  db = openDb(":memory:")
})

function add(code: string, name: string | null = null): number {
  const result = submitKey(db, code, name, NOW)
  if (result.status !== "created") throw new Error("seharusnya baru")
  return result.id
}
const column = (id: number, name: "use_count" | "status") =>
  db
    .query<Record<string, unknown>, [number]>(
      `SELECT ${name} AS v FROM keys WHERE id = ?`,
    )
    .get(id)?.v
const count = () => db.query<{ n: number }, []>("SELECT count(*) AS n FROM keys").get()?.n

test("submitting twice yields duplicate, also for removed keys", () => {
  const id = add("NG-aaaaaaaa")
  expect(submitKey(db, "NG-aaaaaaaa", null, NOW)).toEqual({ status: "duplicate" })
  db.run("UPDATE keys SET status = 'removed' WHERE id = ?", [id])
  expect(submitKey(db, "NG-aaaaaaaa", null, NOW)).toEqual({ status: "duplicate" })
  expect(count()).toBe(1)
})

test("nextKeys returns least used first with only public fields", () => {
  const a = add("NG-aaaaaaaa", "Ali")
  const b = add("NG-bbbbbbbb")
  db.run("UPDATE keys SET use_count = 5 WHERE id = ?", [a])
  expect(nextKeys(db, [], 10).keys).toEqual([
    { id: b, code: "NG-bbbbbbbb", name: null },
    { id: a, code: "NG-aaaaaaaa", name: "Ali" },
  ])
})

test("ties are shuffled", () => {
  for (const c of ["1", "2", "3", "4", "5"]) add(`NG-aaaaaaa${c}`)
  const firsts = new Set(
    Array.from({ length: 50 }, () => nextKeys(db, [], 5).keys[0]?.id),
  )
  expect(firsts.size).toBeGreaterThan(1)
})

test("exclusion, empty states and limit clamp", () => {
  expect(nextKeys(db, [], 5)).toEqual({ keys: [], totalPublished: 0 })
  const ids = Array.from({ length: 25 }, (_, i) =>
    add(`NG-aaaaaa${String(i).padStart(2, "0")}`),
  )
  expect(nextKeys(db, ids, 5)).toEqual({ keys: [], totalPublished: 25 })
  expect(nextKeys(db, [], 999).keys).toHaveLength(20)
  expect(nextKeys(db, [], 0).keys).toHaveLength(1)
})

test("a visitor counts once per key per day", () => {
  const id = add("NG-aaaaaaaa")
  expect(recordUse(db, id, "v1", NOW)).toBe(true)
  recordUse(db, id, "v1", NOW + 1000)
  expect(column(id, "use_count")).toBe(1)
  recordUse(db, id, "v1", NOW + DAY)
  expect(column(id, "use_count")).toBe(2)
  db.run("UPDATE keys SET status = 'hidden' WHERE id = ?", [id])
  expect(recordUse(db, id, "v2", NOW)).toBe(false)
  expect(recordUse(db, 999, "v2", NOW)).toBe(false)
})

test("three different visitors hide a key", () => {
  const id = add("NG-aaaaaaaa")
  expect(reportKey(db, id, "v1", NOW)).toBe("recorded")
  expect(reportKey(db, id, "v1", NOW)).toBe("already")
  reportKey(db, id, "v2", NOW)
  expect(column(id, "status")).toBe("published")
  reportKey(db, id, "v3", NOW)
  expect(column(id, "status")).toBe("hidden")
  expect(nextKeys(db, [], 5).totalPublished).toBe(0)
  expect(reportKey(db, 999, "v1", NOW)).toBe("not_found")
})
