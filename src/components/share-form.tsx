import { ClipboardPasteIcon, Share08Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { postSubmit } from "../lib/api-client"
import { extractKey, whatsappLink } from "../lib/key"
import { ShareGuide } from "./share-guide"
import { DISCLAIMER } from "./site-header"

type State =
  | { kind: "idle" | "sending" }
  | { kind: "error"; message: string }
  | { kind: "done"; message: string; shareCode: string | null }

type Props = {
  days: number
  siteOrigin: string
  onOwnKey: (id: number) => void
}

export function ShareForm({ days, siteOrigin, onOwnKey }: Props) {
  const [input, setInput] = useState("")
  const [name, setName] = useState("")
  const [website, setWebsite] = useState("")
  const [state, setState] = useState<State>({ kind: "idle" })

  const keyField = useRef<HTMLInputElement>(null)

  const [pasteHint, setPasteHint] = useState("")
  const detected = extractKey(input)

  async function paste() {
    try {
      const text = await navigator.clipboard.readText()
      setInput(text.trim())
      setPasteHint(text.trim() ? "" : "Belum ada yang disalin.")
    } catch {
      setPasteHint("Tekan lama di kotak, lalu pilih Tempel.")
      keyField.current?.focus()
    }
  }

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
    if (id) onOwnKey(id)
    setInput("")
    setState({ kind: "done", message: "Key berhasil dikirim.", shareCode: code })
  }

  return (
    <Card id="bagikan">
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg leading-[1.3] font-bold">Bagikan key kamu</h2>
        </CardTitle>
        <CardDescription>Tanpa akun. Tiga langkah saja.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        {days > 0 && <ShareGuide />}
        {days === 0 ? (
          <p>Periode sudah berakhir.</p>
        ) : (
          <form onSubmit={submit} noValidate>
            <FieldGroup>
              <Field data-invalid={state.kind === "error"}>
                <FieldLabel htmlFor="key">Key Nusuk</FieldLabel>
                <div className="flex gap-2">
                  <Input
                    id="key"
                    name="key"
                    ref={keyField}
                    required
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="Key atau link"
                    className="min-w-0 bg-card"
                    value={input}
                    aria-invalid={state.kind === "error"}
                    aria-describedby="terbaca hasil"
                    onChange={(e) => setInput(e.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={paste}>
                    <HugeiconsIcon icon={ClipboardPasteIcon} aria-hidden="true" />
                    Tempel
                  </Button>
                </div>
                <p id="terbaca" aria-live="polite" className="text-sm">
                  {detected ? (
                    <span className="flex items-center gap-1.5 font-semibold">
                      <HugeiconsIcon
                        icon={Tick02Icon}
                        className="size-4"
                        aria-hidden="true"
                      />
                      Key terbaca:{" "}
                      <span translate="no" className="key-code">
                        {detected}
                      </span>
                    </span>
                  ) : (
                    pasteHint
                  )}
                </p>
              </Field>
              <Field>
                <FieldLabel htmlFor="nama">Nama (boleh dikosongkan)</FieldLabel>
                <Input
                  id="nama"
                  className="bg-card"
                  maxLength={30}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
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
              <Button type="submit" size="lg" disabled={state.kind === "sending"}>
                {state.kind === "sending" && <Spinner />}
                {state.kind === "sending" ? "Mengirim…" : "Kirim key"}
              </Button>
            </FieldGroup>
          </form>
        )}
        <div id="hasil" aria-live="polite">
          {state.kind === "error" && (
            <FieldError className="mt-3">{state.message}</FieldError>
          )}
          {state.kind === "done" && <p className="mt-3 font-semibold">{state.message}</p>}
          {state.kind === "done" && state.shareCode && (
            <Button asChild variant="outline" size="lg" className="mt-2 w-full">
              <a
                href={whatsappLink(state.shareCode, siteOrigin)}
                target="_blank"
                rel="noopener"
              >
                <HugeiconsIcon icon={Share08Icon} aria-hidden="true" />
                Ajak lewat WhatsApp
              </a>
            </Button>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">
          {DISCLAIMER} Jangan pernah mengirim kata sandi atau kode OTP.
        </p>
      </CardFooter>
    </Card>
  )
}
