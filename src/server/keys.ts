import type { Database } from "bun:sqlite"

export type PublicKey = { id: number; code: string; name: string | null }

export const REPORT_THRESHOLD = 3
const MAX_BATCH = 20

export function submitKey(
  db: Database,
  code: string,
  name: string | null,
  now: number,
): { status: "created"; id: number } | { status: "duplicate" } {
  const row = db
    .query<{ id: number }, [string, string | null, number, number]>(
      `INSERT INTO keys (code, display_name, status, created_at, published_at)
       VALUES (?, ?, 'published', ?, ?)
       ON CONFLICT (code) DO NOTHING RETURNING id`,
    )
    .get(code, name, now, now)
  return row ? { status: "created", id: row.id } : { status: "duplicate" }
}

export function nextKeys(
  db: Database,
  exclude: number[],
  limit: number,
): { keys: PublicKey[]; totalPublished: number } {
  const size = Math.min(Math.max(Math.trunc(limit) || 1, 1), MAX_BATCH)
  const keys = db
    .query<PublicKey, [string, number]>(
      `SELECT id, code, display_name AS name FROM keys
       WHERE status = 'published' AND id NOT IN (SELECT value FROM json_each(?))
       ORDER BY use_count, random() LIMIT ?`,
    )
    .all(JSON.stringify(exclude), size)
  const total = db
    .query<{ n: number }, []>("SELECT count(*) AS n FROM keys WHERE status = 'published'")
    .get()
  return { keys, totalPublished: total?.n ?? 0 }
}

function isPublished(db: Database, keyId: number): boolean {
  return Boolean(
    db.query("SELECT 1 FROM keys WHERE id = ? AND status = 'published'").get(keyId),
  )
}

export function recordUse(
  db: Database,
  keyId: number,
  visitorHash: string,
  now: number,
): boolean {
  const day = new Date(now).toISOString().slice(0, 10)
  return db.transaction(() => {
    if (!isPublished(db, keyId)) return false
    const inserted = db.run(
      "INSERT OR IGNORE INTO key_uses (key_id, visitor_hash, day) VALUES (?, ?, ?)",
      [keyId, visitorHash, day],
    )
    if (inserted.changes > 0) {
      db.run("UPDATE keys SET use_count = use_count + 1 WHERE id = ?", [keyId])
    }
    return true
  })()
}

export function reportKey(
  db: Database,
  keyId: number,
  visitorHash: string,
  now: number,
): "recorded" | "already" | "not_found" {
  return db.transaction(() => {
    const key = db
      .query<{ status: string }, [number]>("SELECT status FROM keys WHERE id = ?")
      .get(keyId)
    if (!key || key.status === "removed") return "not_found"
    const inserted = db.run(
      `INSERT OR IGNORE INTO key_reports (key_id, visitor_hash, created_at)
       VALUES (?, ?, ?)`,
      [keyId, visitorHash, now],
    )
    if (inserted.changes === 0) return "already"
    db.run(
      `UPDATE keys SET report_count = report_count + 1,
         status = CASE WHEN report_count + 1 >= ? THEN 'hidden' ELSE status END
       WHERE id = ?`,
      [REPORT_THRESHOLD, keyId],
    )
    return "recorded"
  })()
}
