import { createFileRoute } from "@tanstack/react-router"
import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { AdminKey } from "../server/admin"

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: AdminPage,
})

type Listing = { keys: AdminKey[]; total: number; page: number; pageSize: number }
const FILTERS = [
  ["", "Semua"],
  ["published", "Tampil"],
  ["hidden", "Disembunyikan"],
  ["removed", "Dihapus"],
] as const
const OFFLINE = "Koneksi bermasalah. Coba lagi."

async function send(path: string, body?: unknown): Promise<Response | null> {
  try {
    return await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    return null
  }
}

async function errorText(res: Response | null): Promise<string> {
  const data = (await res?.json().catch(() => null)) as { error?: string } | null
  return data?.error ?? OFFLINE
}

function AdminPage() {
  const [listing, setListing] = useState<Listing | null>(null)
  const [signedOut, setSignedOut] = useState(false)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("")
  const [page, setPage] = useState(1)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    const params = new URLSearchParams({ q: query, status, page: String(page) })
    const res = await send(`/api/admin/keys?${params}`)
    if (res?.status === 401) return setSignedOut(true)
    if (!res?.ok) return setError(await errorText(res))
    setError("")
    setSignedOut(false)
    setListing((await res.json()) as Listing)
  }, [query, status, page])

  useEffect(() => {
    load()
  }, [load])

  async function act(key: AdminKey, action: "hide" | "restore" | "remove") {
    if (action === "remove" && !window.confirm(`Hapus ${key.code}?`)) return
    const res = await send(`/api/admin/keys/${key.id}`, { action })
    if (!res?.ok) return setError(await errorText(res))
    load()
  }

  if (signedOut) return <Login onDone={load} />
  const pages = listing ? Math.max(Math.ceil(listing.total / listing.pageSize), 1) : 1

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl">Moderasi key</h1>
        <Button
          variant="outline"
          className="h-11 bg-card"
          onClick={async () => {
            await send("/api/admin/logout", {})
            setListing(null)
            setSignedOut(true)
          }}
        >
          Keluar
        </Button>
      </header>
      <Label htmlFor="q">Cari key</Label>
      <Input
        id="q"
        className="h-11 bg-card"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setPage(1)
        }}
      />
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Saring status</legend>
        {FILTERS.map(([value, label]) => (
          <Button
            key={value}
            className="h-11"
            variant={status === value ? "default" : "outline"}
            aria-pressed={status === value}
            onClick={() => {
              setStatus(value)
              setPage(1)
            }}
          >
            {label}
          </Button>
        ))}
      </fieldset>
      <p role="alert" className="text-destructive">
        {error}
      </p>
      <p>{listing ? `${listing.total} key` : "Memuat…"}</p>
      <ul className="divide-y">
        {listing?.keys.map((key) => (
          <li key={key.id} className="flex flex-wrap items-center gap-2 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono font-bold">{key.code}</p>
              <p className="text-sm">
                {key.name ?? "Hamba Allah"}, status {key.status}, {key.useCount} pakai,{" "}
                {key.reportCount} laporan
              </p>
            </div>
            <Button
              variant="outline"
              className="h-11 bg-card"
              onClick={() => act(key, "hide")}
            >
              Sembunyikan
            </Button>
            <Button
              variant="outline"
              className="h-11 bg-card"
              onClick={() => act(key, "restore")}
            >
              Pulihkan
            </Button>
            <Button
              variant="destructive"
              className="h-11 bg-card"
              onClick={() => act(key, "remove")}
            >
              Hapus
            </Button>
          </li>
        ))}
      </ul>
      <nav className="flex items-center gap-3" aria-label="Halaman">
        <Button
          variant="outline"
          className="h-11 bg-card"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Sebelumnya
        </Button>
        <span>
          {page} dari {pages}
        </span>
        <Button
          variant="outline"
          className="h-11 bg-card"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          Berikutnya
        </Button>
      </nav>
    </main>
  )
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  return (
    <main className="mx-auto max-w-sm p-4">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          const res = await send("/api/admin/login", { password })
          if (!res?.ok) return setError(await errorText(res))
          onDone()
        }}
      >
        <h1 className="text-2xl">Masuk admin</h1>
        <Label htmlFor="password">Kata sandi admin situs ini</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          className="h-11 bg-card"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" className="h-11 w-full">
          Masuk
        </Button>
        <p role="alert" className="text-destructive">
          {error}
        </p>
      </form>
    </main>
  )
}
