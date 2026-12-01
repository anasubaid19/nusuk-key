import type { PublicKey } from "../server/keys"

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }

const OFFLINE = "Koneksi bermasalah. Coba lagi."

async function post<T>(path: string, body: unknown): Promise<Result<T>> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: path.endsWith("/use"),
    })
    const data = res.status === 204 ? null : await res.json()
    return res.ok
      ? { ok: true, data: data as T }
      : { ok: false, error: (data as { error?: string })?.error ?? OFFLINE }
  } catch {
    return { ok: false, error: OFFLINE }
  }
}

export const fetchNext = (exclude: number[], limit: number, pin: number | null) =>
  post<{ keys: PublicKey[]; totalPublished: number }>("/api/keys/next", {
    exclude: exclude.slice(-5000),
    limit,
    pin,
  })

export const postSubmit = (input: string, name: string, website: string) =>
  post<{ status: "created" | "duplicate"; id?: number; code: string }>("/api/keys", {
    input,
    name,
    website,
  })

export const postUse = (id: number) => post<null>(`/api/keys/${id}/use`, {})

export const postReport = (id: number) =>
  post<{ status: "recorded" | "already" }>(`/api/keys/${id}/report`, {})
