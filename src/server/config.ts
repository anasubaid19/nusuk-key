export type Config = {
  databasePath: string
  hmacSecret: string
  adminPassword: string
  siteOrigin: string
  challengeStart: string
  challengeEnd: string
  nusukOpenEnabled: boolean
  port: number
  /** Kiriman situs didahulukan sampai dipakai sebanyak ini. */
  priorityUses: number
  /** Banyaknya kiriman situs terbaru yang masih sering tampil setelah jatahnya habis. */
  warmSize: number
}

type Env = Record<string, string | undefined>

function required(env: Env, name: string, minLength: number): string {
  const value = env[name]?.trim() ?? ""
  if (value.length < minLength) {
    throw new Error(`${name} wajib diisi, minimal ${minLength} karakter`)
  }
  return value
}

function isoDate(env: Env, name: string, fallback: string): string {
  const value = env[name] || fallback
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${name} harus berformat YYYY-MM-DD`)
  }
  return value
}

function positiveInt(env: Env, name: string, fallback: number): number {
  const value = Number(env[name])
  return Number.isInteger(value) && value > 0 ? value : fallback
}

export function loadConfig(env: Env): Config {
  return {
    databasePath: env.DATABASE_PATH || "./data/app.db",
    hmacSecret: required(env, "HMAC_SECRET", 32),
    adminPassword: required(env, "ADMIN_PASSWORD", 12),
    siteOrigin: new URL(required(env, "SITE_ORIGIN", 1)).origin,
    challengeStart: isoDate(env, "CHALLENGE_START", "2026-11-01"),
    challengeEnd: isoDate(env, "CHALLENGE_END", "2026-12-20"),
    nusukOpenEnabled: env.NUSUK_OPEN_ENABLED !== "false",
    port: Number(env.PORT) || 3000,
    priorityUses: positiveInt(env, "PRIORITY_USES", 10),
    warmSize: positiveInt(env, "WARM_SIZE", 100),
  }
}
