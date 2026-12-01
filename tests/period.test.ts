import { expect, test } from "bun:test"
import { daysLeft } from "../src/lib/period"

test("counts Jakarta calendar days including today", () => {
  expect(daysLeft("2026-12-20", Date.parse("2026-12-20T16:59:00Z"))).toBe(1)
  expect(daysLeft("2026-12-20", Date.parse("2026-12-20T17:00:00Z"))).toBe(0)
  expect(daysLeft("2026-12-20", Date.parse("2026-12-01T03:00:00Z"))).toBe(20)
  expect(daysLeft("2026-12-20", Date.parse("2027-01-05T00:00:00Z"))).toBe(0)
})
