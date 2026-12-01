import type { Database } from "bun:sqlite"

export type Bucket = "submit" | "report" | "next" | "use" | "login"

const LIMITS: Record<Bucket, { max: number; windowMs: number }> = {
  submit: { max: 10, windowMs: 3_600_000 },
  report: { max: 20, windowMs: 3_600_000 },
  next: { max: 600, windowMs: 3_600_000 },
  use: { max: 120, windowMs: 3_600_000 },
  login: { max: 5, windowMs: 900_000 },
}

/** IPv4 utuh; IPv6 dipotong ke /64 agar ganti alamat tidak dianggap pengunjung baru. */
function visitorNetwork(ip: string): string {
  const lower = ip.trim().toLowerCase()
  const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  if (mapped?.[1]) return mapped[1]
  if (!lower.includes(":")) return lower
  const [head = "", tail] = lower.split("::")
  const left = head ? head.split(":") : []
  const right = tail ? tail.split(":") : []
  const zeros =
    tail === undefined ? [] : Array(Math.max(8 - left.length - right.length, 0)).fill("0")
  return [...left, ...zeros, ...right]
    .slice(0, 4)
    .map((group) => Number.parseInt(group || "0", 16).toString(16))
    .join(":")
}

export function visitorHash(ip: string, secret: string): string {
  return new Bun.CryptoHasher("sha256", secret).update(visitorNetwork(ip)).digest("hex")
}

export function allow(db: Database, bucket: Bucket, hash: string, now: number): boolean {
  const { max, windowMs } = LIMITS[bucket]
  return db.transaction(() => {
    const row = db
      .query<{ n: number }, [string, string, number]>(
        `SELECT count(*) AS n FROM rate_hits
         WHERE bucket = ? AND visitor_hash = ? AND created_at > ?`,
      )
      .get(bucket, hash, now - windowMs)
    if ((row?.n ?? 0) >= max) return false
    db.run("INSERT INTO rate_hits (bucket, visitor_hash, created_at) VALUES (?, ?, ?)", [
      bucket,
      hash,
      now,
    ])
    return true
  })()
}
