import type { Database } from "bun:sqlite"

export type PublicKey = { id: number; code: string; name: string | null }

export type Source = "site" | "import"
export type Rotation = { quota: number; warmSize: number }

export const REPORT_THRESHOLD = 3
const MAX_BATCH = 20
/** Satu dari setiap enam tempat diberikan ke key lama (kartu utama + 5 baris daftar). */
const OLD_EVERY = 6
const DEFAULT_ROTATION: Rotation = { quota: 10, warmSize: 100 }

export function submitKey(
  db: Database,
  code: string,
  name: string | null,
  now: number,
  source: Source = "site",
): { status: "created"; id: number } | { status: "duplicate" } {
  const row = db
    .query<{ id: number }, [string, string | null, number, number, string]>(
      `INSERT INTO keys (code, display_name, status, created_at, published_at, source)
       VALUES (?, ?, 'published', ?, ?, ?)
       ON CONFLICT (code) DO NOTHING RETURNING id`,
    )
    .get(code, name, now, now, source)
  return row ? { status: "created", id: row.id } : { status: "duplicate" }
}

// ?1 = daftar id yang dikecualikan (JSON), ?2 = jatah, ?3 = ukuran kelompok hangat.
const AVAILABLE = `SELECT id, code, display_name AS name FROM keys
  WHERE status = 'published' AND id NOT IN (SELECT value FROM json_each(?1))`
const WARM_IDS = `SELECT id FROM keys
  WHERE status = 'published' AND source = 'site' AND use_count >= ?2
  ORDER BY created_at DESC, id DESC LIMIT ?3`
const GROUPS = {
  fresh: `${AVAILABLE} AND source = 'site' AND use_count < ?2
    ORDER BY use_count, random() LIMIT ?4`,
  warm: `${AVAILABLE} AND id IN (${WARM_IDS}) ORDER BY random() LIMIT ?4`,
  old: `${AVAILABLE} AND NOT (source = 'site' AND use_count < ?2)
    AND id NOT IN (${WARM_IDS}) ORDER BY random() LIMIT ?4`,
}

/** Susun tempat: lima untuk kiriman situs, satu untuk key lama; kelompok kosong digantikan. */
function arrange(priority: PublicKey[], old: PublicKey[], size: number): PublicKey[] {
  const result: PublicKey[] = []
  let p = 0
  let o = 0
  while (result.length < size && (p < priority.length || o < old.length)) {
    const wantsOld = result.length % OLD_EVERY === OLD_EVERY - 1
    const useOld = o < old.length && (wantsOld || p >= priority.length)
    result.push((useOld ? old[o++] : priority[p++]) as PublicKey)
  }
  return result
}

export function nextKeys(
  db: Database,
  exclude: number[],
  limit: number,
  { quota, warmSize }: Rotation = DEFAULT_ROTATION,
  pin: number | null = null,
): { keys: PublicKey[]; totalPublished: number } {
  const size = Math.min(Math.max(Math.trunc(limit) || 1, 1), MAX_BATCH)
  // Key yang sedang ditampilkan di perangkat ini tetap di depan selama masih tersedia.
  const pinned =
    pin === null || exclude.includes(pin)
      ? null
      : db
          .query<PublicKey, [number]>(
            `SELECT id, code, display_name AS name FROM keys
             WHERE id = ? AND status = 'published'`,
          )
          .get(pin)
  const excluded = JSON.stringify(pinned ? [...exclude, pinned.id] : exclude)
  const pick = (sql: string) =>
    db
      .query<PublicKey, Record<string, string | number>>(sql)
      .all({ "?1": excluded, "?2": quota, "?3": warmSize, "?4": size })
  const priority = [...pick(GROUPS.fresh), ...pick(GROUPS.warm)]
  const total = db
    .query<{ n: number }, []>("SELECT count(*) AS n FROM keys WHERE status = 'published'")
    .get()
  const arranged = arrange(priority, pick(GROUPS.old), size)
  return {
    keys: pinned ? [pinned, ...arranged].slice(0, size) : arranged,
    totalPublished: total?.n ?? 0,
  }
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
