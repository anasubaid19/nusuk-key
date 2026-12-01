import { Share08Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { postSubmit } from "../lib/api-client"
import { extractKey, whatsappLink } from "../lib/key"
import { browserStorage, createUsedStore } from "../lib/used-store"
import { DISCLAIMER } from "./site-header"

type State =
  | { kind: "idle" | "sending" }
  | { kind: "error"; message: string }
  | { kind: "done"; message: string; shareCode: string | null }

const FIELD = "mt-1 h-13 rounded-xl bg-card text-base md:text-base"

export function ShareForm({ days, siteOrigin }: { days: number; siteOrigin: string }) {
  const [input, setInput] = useState("")
  const [name, setName] = useState("")
  const [website, setWebsite] = useState("")
  const [state, setState] = useState<State>({ kind: "idle" })

  const keyField = useRef<HTMLInputElement>(null)

  function showError(message: string) {
    setState({ kind: "error", message })
    keyField.current?.focus()
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!extractKey(input)) {
      return showError("Format key: NG- lalu 8 huruf atau angka.")
    }
    setState({ kind: "sending" })
    const result = await postSubmit(input, name, website)
    if (!result.ok) return showError(result.error)
    const { status, id, code } = result.data
    if (status === "duplicate") {
      return setState({ kind: "done", message: "Key ini sudah ada.", shareCode: null })
    }
    if (id) createUsedStore(browserStorage()).markMine(id)
    setInput("")
    setState({ kind: "done", message: "Key berhasil dikirim.", shareCode: code })
  }

  return (
    <section
      id="bagikan"
      aria-labelledby="bagikan-judul"
      className="rounded-xl border bg-card p-5"
    >
      <h2 id="bagikan-judul" className="mb-2 text-2xl">
        Bagikan key kamu
      </h2>
      {days === 0 ? (
        <p>Periode sudah berakhir.</p>
      ) : (
        <form onSubmit={submit} noValidate>
          <Label htmlFor="key" className="text-base">
            Key Nusuk
          </Label>
          <Input
            id="key"
            name="key"
            ref={keyField}
            required
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Tempel key atau link dari Nusuk"
            className={FIELD}
            value={input}
            aria-invalid={state.kind === "error"}
            aria-describedby="hasil"
            onChange={(e) => setInput(e.target.value)}
          />
          <Label htmlFor="nama" className="mt-3 text-base">
            Nama (boleh dikosongkan)
          </Label>
          <Input
            id="nama"
            maxLength={30}
            className={FIELD}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {/* Honeypot: hanya bot yang mengisi. */}
          <div aria-hidden="true" className="absolute -left-[9999px]">
            <input
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            disabled={state.kind === "sending"}
            className="mt-4 h-14 w-full rounded-xl text-[1.05rem] font-extrabold"
          >
            {state.kind === "sending" ? "Mengirim…" : "Kirim key"}
          </Button>
        </form>
      )}
      <div id="hasil" aria-live="polite">
        {state.kind === "error" && (
          <p className="mt-3 font-semibold text-destructive">{state.message}</p>
        )}
        {state.kind === "done" && <p className="mt-3 font-semibold">{state.message}</p>}
        {state.kind === "done" && state.shareCode && (
          <Button
            asChild
            variant="outline"
            className="mt-2 h-12 w-full rounded-xl border-2 border-deep bg-card font-bold text-deep"
          >
            <a
              href={whatsappLink(state.shareCode, siteOrigin)}
              target="_blank"
              rel="noopener"
            >
              <HugeiconsIcon icon={Share08Icon} className="size-5" aria-hidden="true" />
              Ajak lewat WhatsApp
            </a>
          </Button>
        )}
      </div>
      <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
        {DISCLAIMER} Jangan pernah mengirim kata sandi atau kode OTP.
      </p>
    </section>
  )
}
