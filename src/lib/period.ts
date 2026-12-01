const DAY = 86_400_000
const JAKARTA_OFFSET = 7 * 3_600_000

/** Sisa hari kalender WIB sampai `end`, termasuk hari ini. 0 bila sudah lewat. */
export function daysLeft(end: string, now: number): number {
  const today = Math.floor((now + JAKARTA_OFFSET) / DAY)
  const last = Math.floor(Date.parse(end) / DAY)
  return Math.max(last - today + 1, 0)
}
