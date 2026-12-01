import type { PublicKey } from "../server/keys"

export type Excluded = { gone: Set<number>; used: Set<number> }

/**
 * Gabungkan jawaban server ke antrean saat ini. `gone` (dilewati atau milik sendiri)
 * tidak pernah tampil; `used` hanya menahan key baru, bukan yang sedang tampil.
 */
export function mergeQueue(
  current: PublicKey[],
  incoming: PublicKey[],
  { gone, used }: Excluded,
): PublicKey[] {
  const merged = current.filter((key) => !gone.has(key.id))
  const seen = new Set(merged.map((key) => key.id))
  for (const key of incoming) {
    if (gone.has(key.id) || used.has(key.id) || seen.has(key.id)) continue
    seen.add(key.id)
    merged.push(key)
  }
  return merged
}

export function emptyReason(
  totalPublished: number,
  hasHistory: boolean,
): "none" | "own" | "used" {
  if (totalPublished === 0) return "none"
  return hasHistory ? "used" : "own"
}
