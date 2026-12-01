import { Copy01Icon, LinkSquare02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/ui/button"
import { nusukLink } from "../lib/key"
import type { useKeys } from "../lib/use-keys"

type Keys = ReturnType<typeof useKeys>

const BIG = "h-14 w-full rounded-xl text-[1.05rem] font-extrabold"

function Khatam() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="mx-auto mb-1 size-10 text-brass"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden="true"
    >
      <path d="M11 11h26v26H11zM24 5.6 42.4 24 24 42.4 5.6 24z" />
    </svg>
  )
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mihrab bg-card p-2 shadow-[0_18px_40px_rgba(20,35,59,0.18)]">
      <div className="mihrab-inner min-h-80 px-5 pt-6 pb-4 text-center">
        <Khatam />
        {children}
      </div>
    </div>
  )
}

export function KeyCard({ keys, openEnabled }: { keys: Keys; openEnabled: boolean }) {
  const { phase, current, emptyReason, manualCode } = keys

  if (phase === "loading") {
    return (
      <Frame>
        <p>Mengambil key…</p>
        <div className="mx-auto mt-4 h-10 w-3/4 animate-pulse rounded-lg bg-muted" />
        <div className="mt-6 h-14 animate-pulse rounded-xl bg-muted" />
      </Frame>
    )
  }
  if (phase === "error") {
    return (
      <Frame>
        <p className="mb-4">Daftar key gagal dimuat.</p>
        <Button className={BIG} onClick={keys.retry}>
          Coba lagi
        </Button>
      </Frame>
    )
  }
  if (!current) {
    return (
      <Frame>
        {emptyReason === "used" ? (
          <>
            <p className="mb-4">Semua key di sini sudah kamu pakai.</p>
            <Button className={BIG} onClick={keys.showAgain}>
              Tampilkan lagi
            </Button>
          </>
        ) : (
          <>
            <p className="mb-4">
              {emptyReason === "none"
                ? "Belum ada key yang dapat ditampilkan. Kamu bisa menjadi orang pertama yang membagikannya."
                : "Baru ada key milikmu di sini. Key peserta lain akan muncul setelah mereka berbagi."}
            </p>
            <Button asChild className={BIG}>
              <a href="#bagikan">Bagikan key kamu</a>
            </Button>
          </>
        )}
      </Frame>
    )
  }

  const used = keys.usedIds.includes(current.id)
  return (
    <Frame>
      <h2 className="font-sans text-sm font-semibold text-muted-foreground">
        Key untukmu
      </h2>
      <p className="my-1 font-mono text-[clamp(1.6rem,8vw,2.6rem)] font-extrabold break-all">
        {current.code}
      </p>
      <p className="mb-4 text-sm text-muted-foreground">
        Dibagikan oleh {current.name ?? "Hamba Allah"}
        {used ? ". Sudah kamu pakai." : ""}
      </p>
      <div className="grid gap-2.5">
        {openEnabled && (
          <Button asChild className={BIG}>
            <a
              href={nusukLink(current.code)}
              target="_blank"
              rel="noopener"
              onClick={() => keys.open(current)}
            >
              <HugeiconsIcon
                icon={LinkSquare02Icon}
                className="size-5"
                aria-hidden="true"
              />
              Buka di Nusuk
            </a>
          </Button>
        )}
        <Button
          variant={openEnabled ? "outline" : "default"}
          className={`${BIG} ${openEnabled ? "border-2 border-deep bg-card text-deep" : ""}`}
          onClick={() => keys.copy(current)}
        >
          <HugeiconsIcon icon={Copy01Icon} className="size-5" aria-hidden="true" />
          Salin key
        </Button>
      </div>
      {manualCode === current.code && <ManualCopy code={manualCode} />}
      <div className="mt-1 flex flex-wrap justify-center gap-x-2">
        <Button
          variant="link"
          className="h-11 text-tile underline"
          onClick={() => keys.skip(current)}
        >
          Tidak diterima? Coba key lain
        </Button>
        <Button
          variant="link"
          className="h-11 text-muted-foreground underline"
          onClick={() => keys.report(current)}
        >
          Laporkan key
        </Button>
      </div>
    </Frame>
  )
}

export function ManualCopy({ code }: { code: string }) {
  return (
    <input
      readOnly
      value={code}
      aria-label="Salin kode ini secara manual"
      className="mt-3 h-12 w-full rounded-lg border border-input text-center font-mono text-base"
      ref={(node) => node?.select()}
    />
  )
}
