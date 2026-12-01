import { expect, test } from "bun:test"
import { emptyReason, mergeQueue } from "../src/lib/queue"

const key = (id: number) => ({ id, code: `NG-aaaaaaa${id}`, name: null })
const ids = (keys: { id: number }[]) => keys.map((k) => k.id)

test("a late response cannot bring back a skipped or own key, nor duplicate", () => {
  const current = [key(2), key(3)]
  const incoming = [key(1), key(3), key(4), key(5), key(6)]
  const merged = mergeQueue(current, incoming, {
    gone: new Set([1, 5]),
    used: new Set([6]),
  })
  expect(ids(merged)).toEqual([2, 3, 4])
})

test("a key already on screen stays after being used, but not after being skipped", () => {
  const merged = mergeQueue([key(1), key(2)], [], {
    gone: new Set([2]),
    used: new Set([1]),
  })
  expect(ids(merged)).toEqual([1])
})

test("empty reasons differ for none, only own keys, and all used", () => {
  expect(emptyReason(0, false)).toBe("none")
  expect(emptyReason(1, false)).toBe("own")
  expect(emptyReason(3, true)).toBe("used")
})
