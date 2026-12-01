import { Database } from "bun:sqlite"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { type Config, loadConfig } from "./config"

const SCHEMA = `
CREATE TABLE IF NOT EXISTS keys (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  display_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('published', 'hidden', 'removed')),
  use_count INTEGER NOT NULL DEFAULT 0,
  report_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  published_at INTEGER,
  source TEXT NOT NULL DEFAULT 'site' CHECK (source IN ('site', 'import'))
);
CREATE INDEX IF NOT EXISTS keys_rotation ON keys (status, use_count);
CREATE TABLE IF NOT EXISTS key_reports (
  id INTEGER PRIMARY KEY,
  key_id INTEGER NOT NULL REFERENCES keys (id) ON DELETE CASCADE,
  visitor_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (key_id, visitor_hash)
);
CREATE TABLE IF NOT EXISTS key_uses (
  key_id INTEGER NOT NULL REFERENCES keys (id) ON DELETE CASCADE,
  visitor_hash TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (key_id, visitor_hash, day)
);
CREATE TABLE IF NOT EXISTS rate_hits (
  bucket TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_lookup ON rate_hits (bucket, visitor_hash, created_at);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
`

/** Database versi pertama belum punya kolom `source`. */
function migrate(db: Database): void {
  const columns = db.query<{ name: string }, []>("PRAGMA table_info(keys)").all()
  if (columns.some((column) => column.name === "source")) return
  db.run(
    "ALTER TABLE keys ADD COLUMN source TEXT NOT NULL DEFAULT 'site' CHECK (source IN ('site', 'import'))",
  )
}

export function openDb(path: string): Database {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path, { create: true })
  db.run("PRAGMA journal_mode = WAL")
  db.run("PRAGMA foreign_keys = ON")
  db.run("PRAGMA busy_timeout = 5000")
  db.exec(SCHEMA)
  migrate(db)
  return db
}

let context: { db: Database; config: Config } | undefined

export function getContext(): { db: Database; config: Config } {
  if (!context) {
    const config = loadConfig(process.env)
    context = { db: openDb(config.databasePath), config }
  }
  return context
}
