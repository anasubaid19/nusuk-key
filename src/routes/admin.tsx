import { createFileRoute } from "@tanstack/react-router"
import { useCallback, useEffect, useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { AdminKey } from "../server/admin"

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: AdminPage,
})

type Listing = { keys: AdminKey[]; total: number; page: number; pageSize: number }
const STATUS_LABEL = {
  published: "Tampil",
  hidden: "Disembunyikan",
  removed: "Dihapus",
} as const
const FILTERS = [
  ["all", "Semua"],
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
  const [status, setStatus] = useState("all")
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
    const res = await send(`/api/admin/keys/${key.id}`, { action })
    if (!res?.ok) return setError(await errorText(res))
    load()
  }

  if (signedOut) return <Login onDone={load} />
  const pages = listing ? Math.max(Math.ceil(listing.total / listing.pageSize), 1) : 1

  return (
    <main className="mx-auto max-w-4xl p-4">
      <Card>
        <CardHeader className="flex items-center justify-between gap-3">
          <CardTitle>
            <h1 className="text-xl leading-[1.3] font-bold">Moderasi key</h1>
          </CardTitle>
          <Button
            variant="outline"
            onClick={async () => {
              await send("/api/admin/logout", {})
              setListing(null)
              setSignedOut(true)
            }}
          >
            Keluar
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field>
            <FieldLabel htmlFor="q">Cari key</FieldLabel>
            <Input
              id="q"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
            />
          </Field>
          <FieldError>{error}</FieldError>
          <Tabs
            value={status}
            onValueChange={(value) => {
              setStatus(value)
              setPage(1)
            }}
          >
            <TabsList className="max-w-full overflow-x-auto">
              {FILTERS.map(([value, label]) => (
                <TabsTrigger key={value} value={value}>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={status} className="grid gap-3">
              <p className="text-muted-foreground tabular-nums">
                {listing ? `${listing.total} key` : "Memuat…"}
              </p>
              <KeyTable keys={listing?.keys ?? []} onAct={act} />
            </TabsContent>
          </Tabs>
          <nav className="flex items-center justify-between gap-3" aria-label="Halaman">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Sebelumnya
            </Button>
            <span className="tabular-nums">
              {page} dari {pages}
            </span>
            <Button
              variant="outline"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Berikutnya
            </Button>
          </nav>
        </CardContent>
      </Card>
    </main>
  )
}

type Action = "hide" | "restore" | "remove"

function KeyTable(props: {
  keys: AdminKey[]
  onAct: (key: AdminKey, action: Action) => void
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Key</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Pakai</TableHead>
          <TableHead>Laporan</TableHead>
          <TableHead>Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.keys.map((key) => (
          <TableRow key={key.id}>
            <TableCell>
              <p translate="no" className="key-code font-bold">
                {key.code}
              </p>
              <p className="text-muted-foreground">
                <bdi>{key.name ?? "Hamba Allah"}</bdi>
              </p>
            </TableCell>
            <TableCell>
              <Badge variant={key.status === "published" ? "default" : "secondary"}>
                {STATUS_LABEL[key.status]}
              </Badge>
            </TableCell>
            <TableCell className="tabular-nums">{key.useCount}</TableCell>
            <TableCell className="tabular-nums">{key.reportCount}</TableCell>
            <TableCell>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => props.onAct(key, "hide")}>
                  Sembunyikan
                </Button>
                <Button variant="outline" onClick={() => props.onAct(key, "restore")}>
                  Pulihkan
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">Hapus</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Hapus {key.code}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Key tidak tampil lagi dan tidak bisa dikirim ulang.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Batal</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={() => props.onAct(key, "remove")}
                      >
                        Hapus
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  return (
    <main className="mx-auto max-w-sm p-4 pt-16">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-xl leading-[1.3] font-bold">Masuk admin</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const res = await send("/api/admin/login", { password })
              if (!res?.ok) return setError(await errorText(res))
              onDone()
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="password">Kata sandi admin situs ini</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Button type="submit" size="lg">
                Masuk
              </Button>
              <FieldError>{error}</FieldError>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
