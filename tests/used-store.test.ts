import { expect, test } from "bun:test"
import { createUsedStore } from "../src/lib/used-store"

function memory(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  } as Storage
}
const broken = {
  getItem: () => {
    throw new Error("diblokir")
  },
  setItem: () => {
    throw new Error("diblokir")
  },
} as unknown as Storage

test.each([
  ["null", null],
  ["blocked", broken],
  ["corrupt", memory({ "nk-used": "{rusak" })],
  ["wrong shape", memory({ "nk-used": '{"a":1}' })],
])("keeps working with %s storage", (_label, storage) => {
  const store = createUsedStore(storage)
  expect(store.used()).toEqual([])
  store.markUsed(3)
  store.markMine(4)
  expect(store.used()).toEqual([3])
  expect(store.mine()).toEqual([4])
})

test("persists without duplicates and reset keeps own keys", () => {
  const storage = memory()
  const store = createUsedStore(storage)
  store.markUsed(1)
  store.markUsed(1)
  store.markMine(2)
  expect(createUsedStore(storage).used()).toEqual([1])
  store.resetUsed()
  expect(createUsedStore(storage).used()).toEqual([])
  expect(createUsedStore(storage).mine()).toEqual([2])
})

test("drops the oldest beyond five thousand in total", () => {
  const store = createUsedStore(memory())
  store.markMine(999_999)
  for (let id = 1; id <= 5001; id++) store.markUsed(id)
  expect(store.used().length + store.mine().length).toBe(5000)
  expect(store.used()[0]).toBe(3)
  expect(store.used().at(-1)).toBe(5001)
})

test("a second instance's own key is not erased by a later save", () => {
  const storage = memory()
  const page = createUsedStore(storage)
  createUsedStore(storage).markMine(42)
  page.markUsed(7)
  expect(page.mine()).toEqual([42])
  expect(createUsedStore(storage).mine()).toEqual([42])
})
