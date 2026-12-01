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

test("nextKeys returns only public fields", () => {
  const a = add("NG-aaaaaaaa", "Ali")
  expect(nextKeys(db, [], 10).keys).toEqual([{ id: a, code: "NG-aaaaaaaa", name: "Ali" }])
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

const ROTATION = { quota: 3, warmSize: 2 }
const used = (id: number, count: number) =>
  db.run("UPDATE keys SET use_count = ? WHERE id = ?", [count, id])
function addImported(code: string): number {
  const result = submitKey(db, code, null, NOW, "import")
  if (result.status !== "created") throw new Error("seharusnya baru")
  return result.id
}
function addAt(code: string, at: number): number {
  const result = submitKey(db, code, null, at)
  if (result.status !== "created") throw new Error("seharusnya baru")
  return result.id
}
const order = (limit = 20) => nextKeys(db, [], limit, ROTATION).keys.map((k) => k.id)

test("site keys under their quota come first, fewest used first", () => {
  addImported("NG-impor001")
  const spent = add("NG-aaaaaaa1")
  const some = add("NG-aaaaaaa2")
  const none = add("NG-aaaaaaa3")
  used(spent, 3)
  used(some, 2)
  expect(order().slice(0, 3)).toEqual([none, some, spent])
})

test("imported keys never get the new-key priority and are shuffled", () => {
  const imports = ["1", "2", "3", "4"].map((c) => addImported(`NG-impor00${c}`))
  const mine = add("NG-aaaaaaa1")
  expect(order()[0]).toBe(mine)
  const seconds = new Set(Array.from({ length: 200 }, () => order()[1]))
  expect([...seconds].sort()).toEqual([...imports].sort())
})

test("only the newest spent site keys stay warm, ahead of the rest", () => {
  const oldest = addAt("NG-aaaaaaa1", NOW - 3000)
  const middle = addAt("NG-aaaaaaa2", NOW - 2000)
  const newest = addAt("NG-aaaaaaa3", NOW - 1000)
  for (const id of [oldest, middle, newest]) used(id, 5)
  const imported = addImported("NG-impor001")
  for (let i = 0; i < 30; i++) {
    const ids = order()
    expect(ids.slice(0, 2).sort()).toEqual([middle, newest].sort())
    expect(ids.slice(2).sort()).toEqual([oldest, imported].sort())
  }
})

test("every sixth place goes to an old key", () => {
  const site = Array.from({ length: 12 }, (_, i) =>
    add(`NG-situs${String(i).padStart(3, "0")}`),
  )
  const imports = Array.from({ length: 5 }, (_, i) => addImported(`NG-impor00${i}`))
  const ids = order(12)
  expect(imports).toContain(ids[5] as number)
  expect(imports).toContain(ids[11] as number)
  for (const i of [0, 1, 2, 3, 4, 6, 7, 8, 9, 10])
    expect(site).toContain(ids[i] as number)
})

test("one group fills in when the other is empty, without duplicates", () => {
  const site = Array.from({ length: 8 }, (_, i) => add(`NG-situs00${i}`))
  expect(order().sort()).toEqual([...site].sort())
})

test("a pinned key stays first while it is still available", () => {
  const ids = Array.from({ length: 8 }, (_, i) => add(`NG-pinned0${i}`))
  const pin = ids[5] as number
  for (let i = 0; i < 20; i++) {
    const result = nextKeys(db, [], 4, ROTATION, pin).keys.map((k) => k.id)
    expect(result[0]).toBe(pin)
    expect(new Set(result).size).toBe(4)
  }
  expect(nextKeys(db, [], 1, ROTATION, pin).keys.map((k) => k.id)).toEqual([pin])
})

test("a pin is ignored when the key is used, hidden or unknown", () => {
  const a = add("NG-aaaaaaaa")
  const b = add("NG-bbbbbbbb")
  expect(nextKeys(db, [a], 5, ROTATION, a).keys.map((k) => k.id)).toEqual([b])
  db.run("UPDATE keys SET status = 'hidden' WHERE id = ?", [a])
  expect(nextKeys(db, [], 5, ROTATION, a).keys.map((k) => k.id)).toEqual([b])
  expect(nextKeys(db, [], 5, ROTATION, 999).keys.map((k) => k.id)).toEqual([b])
})
