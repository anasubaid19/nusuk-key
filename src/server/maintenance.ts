import { Database } from "bun:sqlite"
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import type { Config } from "./config"

const HOUR = 3_600_000
const DAY = 24 * HOUR
const HASH_TTL = 7 * DAY
const RETENTION_AFTER_END = 30 * DAY
const BACKUP_NAME = /^app-\d+\.db$/

export function backupDir(config: Config): string {
  return join(dirname(config.databasePath), "backups")
}

export function isRetentionOver(config: Config, now: number): boolean {
  return now >= Date.parse(config.challengeEnd) + RETENTION_AFTER_END
}

function listBackups(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => BACKUP_NAME.test(name))
    .sort()
}

export function runCleanup(db: Database, config: Config, now: number): void {
  const oldest = now - HASH_TTL
  // Batas login 15 menit dan lainnya 1 jam, jadi 1 jam cukup untuk semua.
  db.run("DELETE FROM rate_hits WHERE created_at < ?", [now - HOUR])
  db.run("DELETE FROM key_reports WHERE created_at < ?", [oldest])
  db.run("DELETE FROM key_uses WHERE day < ?", [
    new Date(oldest).toISOString().slice(0, 10),
  ])
  db.run("DELETE FROM admin_sessions WHERE expires_at <= ?", [now])
  if (!isRetentionOver(config, now)) return
  db.run("DELETE FROM keys")
  const dir = backupDir(config)
  for (const name of listBackups(dir)) rmSync(join(dir, name))
}

/** Salinan cadangan tidak membawa hash pengunjung atau sesi admin. */
function stripVisitorData(file: string): void {
  const copy = new Database(file)
  copy.run("PRAGMA secure_delete = ON")
  for (const table of ["key_reports", "key_uses", "rate_hits", "admin_sessions"]) {
    copy.run(`DELETE FROM ${table}`)
  }
  copy.run("VACUUM")
  copy.close()
}

export function runBackup(db: Database, dir: string, now: number, keep = 7): string {
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `app-${now}.db`)
  rmSync(file, { force: true })
  db.run("VACUUM INTO ?", [file])
  stripVisitorData(file)
  for (const name of listBackups(dir).slice(0, -keep)) rmSync(join(dir, name))
  return file
}
