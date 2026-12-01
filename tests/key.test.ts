import { expect, test } from "bun:test"
import { cleanName, extractKey, nusukLink, whatsappLink } from "../src/lib/key"

test.each([
  ["  ng-aB3dE6gH ", "NG-aB3dE6gH"],
  ["https://services.nusuk.sa/app?p=27&id=NG-aB3dE6gH", "NG-aB3dE6gH"],
  ["https%3A%2F%2Fx%3Fid%3DNG-aB3dE6gH", "NG-aB3dE6gH"],
  ["Bantu saya ya, key: NG–aB3dE6gH 🤲", "NG-aB3dE6gH"],
  ["NG-aB3dE6gH dan NG-zzzzzzzz", "NG-aB3dE6gH"],
  ["100% NG-aB3dE6gH", "NG-aB3dE6gH"],
  ["NG-aB3dE6gHx", null],
  ["NG-abc", null],
])("extractKey(%p)", (input, expected) => {
  expect(extractKey(input)).toBe(expected)
})

test("cleanName accepts, trims and strips control characters", () => {
  expect(cleanName("  Muh.Ali  ")).toEqual({ ok: true, name: "Muh.Ali" })
  expect(cleanName("")).toEqual({ ok: true, name: null })
  expect(cleanName(undefined)).toEqual({ ok: true, name: null })
  expect(cleanName("A‮b\u0000")).toEqual({ ok: true, name: "Ab" })
})

test("cleanName rejects long names, links and phone numbers", () => {
  expect(cleanName("a".repeat(31)).ok).toBe(false)
  expect(cleanName("cek www.situs.com").ok).toBe(false)
  expect(cleanName("wa 0812-3456-78").ok).toBe(false)
})

test("nusukLink and whatsappLink", () => {
  expect(nusukLink("NG-aB3dE6gH")).toBe(
    "https://services.nusuk.sa/app?p=27&id=NG-aB3dE6gH",
  )
  const link = whatsappLink("NG-aB3dE6gH", "https://contoh.test")
  expect(link.startsWith("https://wa.me/?text=")).toBe(true)
  const text = decodeURIComponent(link.split("text=")[1] ?? "")
  expect(text).toContain("NG-aB3dE6gH")
  expect(text).toContain("https://contoh.test")
})

test.each([
  ["Diskon 100%! https://x/app?id%3DNG%2DZz99Yy88", "NG-Zz99Yy88"],
  ["NG‎-aB3dE6gH", "NG-aB3dE6gH"],
  ["NG­aB3dE6gH", "NG-aB3dE6gH"],
  ["NG−aB3dE6gH", "NG-aB3dE6gH"],
  ["NG－aB3dE6gH", "NG-aB3dE6gH"],
])("pasted variants %p", (input, expected) => {
  expect(extractKey(input)).toBe(expected)
})
