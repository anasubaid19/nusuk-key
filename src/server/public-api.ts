import type { Database } from "bun:sqlite"
import { cleanName, extractKey } from "../lib/key"
import { daysLeft } from "../lib/period"
import type { Config } from "./config"
import { clientIp, fail, json, noContent, readJson } from "./http"
import { nextKeys, recordUse, reportKey, submitKey } from "./keys"
import { allow, type Bucket, visitorHash } from "./limits"

export type Deps = { db: Database; config: Config; now: () => number }

const SMALL_BODY = 4 * 1024
const NEXT_BODY = 64 * 1024
const MAX_EXCLUDE = 5000
const NOT_FOUND = "Key tidak ditemukan."

type Guarded =
  | { ok: true; body: Record<string, unknown>; visitor: string }
  | { ok: false; res: Response }

async function guard(
  request: Request,
  deps: Deps,
  bucket: Bucket,
  maxBytes = SMALL_BODY,
): Promise<Guarded> {
  const parsed = await readJson(request, deps.config, maxBytes)
  const visitor = visitorHash(clientIp(request), deps.config.hmacSecret)
  // Isian rusak tetap dihitung, supaya percobaan acak ikut dibatasi.
  if (!allow(deps.db, bucket, visitor, deps.now())) {
    return { ok: false, res: fail(429, "Terlalu sering. Coba lagi nanti.") }
  }
  return parsed.ok ? { ok: true, body: parsed.body, visitor } : parsed
}

function keyId(raw: string): number | null {
  return /^[1-9]\d{0,14}$/.test(raw) ? Number(raw) : null
}

export async function handleSubmit(request: Request, deps: Deps): Promise<Response> {
  const guarded = await guard(request, deps, "submit")
  if (!guarded.ok) return guarded.res
  const { input, name, website } = guarded.body
  if (daysLeft(deps.config.challengeEnd, deps.now()) === 0) {
    return fail(410, "Periode sudah berakhir.")
  }
  const code = typeof input === "string" ? extractKey(input) : null
  if (!code) return fail(400, "Format key: NG- lalu 8 huruf atau angka.")
  const cleaned =
    name === undefined || typeof name === "string"
      ? cleanName(name)
      : { ok: false as const }
  if (!cleaned.ok) {
    return fail(400, "Nama maksimal 30 karakter, tanpa link atau nomor telepon.")
  }
  if (website) return json({ status: "created", id: 0, code }, 201)
  const result = submitKey(deps.db, code, cleaned.name, deps.now())
  return result.status === "created"
    ? json({ status: "created", id: result.id, code }, 201)
    : json({ status: "duplicate", code })
}

export async function handleNext(request: Request, deps: Deps): Promise<Response> {
  const guarded = await guard(request, deps, "next", NEXT_BODY)
  if (!guarded.ok) return guarded.res
  const { exclude = [], limit = 6, pin = null } = guarded.body
  const isIdList =
    Array.isArray(exclude) &&
    exclude.length <= MAX_EXCLUDE &&
    exclude.every((id) => Number.isSafeInteger(id))
  const isPin = pin === null || Number.isSafeInteger(pin)
  if (!isIdList || !isPin || typeof limit !== "number") {
    return fail(400, "Isian tidak terbaca.")
  }
  const { priorityUses: quota, warmSize } = deps.config
  const rotation = { quota, warmSize }
  return json(
    nextKeys(deps.db, exclude as number[], limit, rotation, pin as number | null),
  )
}

export async function handleUse(
  request: Request,
  deps: Deps,
  id: string,
): Promise<Response> {
  const guarded = await guard(request, deps, "use")
  if (!guarded.ok) return guarded.res
  const parsed = keyId(id)
  const used = parsed && recordUse(deps.db, parsed, guarded.visitor, deps.now())
  return used ? noContent() : fail(404, NOT_FOUND)
}

export async function handleReport(
  request: Request,
  deps: Deps,
  id: string,
): Promise<Response> {
  const guarded = await guard(request, deps, "report")
  if (!guarded.ok) return guarded.res
  const parsed = keyId(id)
  const status = parsed
    ? reportKey(deps.db, parsed, guarded.visitor, deps.now())
    : "not_found"
  return status === "not_found" ? fail(404, NOT_FOUND) : json({ status })
}
