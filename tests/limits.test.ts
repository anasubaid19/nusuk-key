import { expect, test } from "bun:test"
import { openDb } from "../src/server/db"
import { allow, visitorHash } from "../src/server/limits"

const S = "s".repeat(32)

test("IPv6 addresses in one /64 are one visitor", () => {
  expect(visitorHash("2001:db8:1:2::1", S)).toBe(
    visitorHash("2001:db8:1:2:ffff:1:2:3", S),
  )
  expect(visitorHash("2001:db8:1:2::1", S)).toBe(
    visitorHash("2001:0DB8:0001:0002:0:0:0:9", S),
  )
  expect(visitorHash("2001:db8:1:3::1", S)).not.toBe(visitorHash("2001:db8:1:2::1", S))
})

test("IPv4-mapped equals IPv4 and the hash hides the address", () => {
  expect(visitorHash("::ffff:1.2.3.4", S)).toBe(visitorHash("1.2.3.4", S))
  expect(visitorHash("1.2.3.4", S)).toMatch(/^[0-9a-f]{64}$/)
  expect(visitorHash("1.2.3.4", S)).not.toBe(visitorHash("1.2.3.4", "t".repeat(32)))
})

test("submit allows ten per hour and recovers", () => {
  const db = openDb(":memory:")
  for (let i = 0; i < 10; i++) expect(allow(db, "submit", "v", 1000)).toBe(true)
  expect(allow(db, "submit", "v", 2000)).toBe(false)
  expect(allow(db, "report", "v", 2000)).toBe(true)
  expect(allow(db, "submit", "w", 2000)).toBe(true)
  expect(allow(db, "submit", "v", 1000 + 3_601_000)).toBe(true)
})

test("login allows five per fifteen minutes", () => {
  const db = openDb(":memory:")
  for (let i = 0; i < 5; i++) expect(allow(db, "login", "v", 0)).toBe(true)
  expect(allow(db, "login", "v", 899_000)).toBe(false)
  expect(allow(db, "login", "v", 901_000)).toBe(true)
})
