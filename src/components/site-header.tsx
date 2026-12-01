import { Key01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

export const DISCLAIMER =
  "Situs komunitas ini tidak berafiliasi dengan Nusuk. Validasi key dilakukan oleh aplikasi Nusuk."

export function SiteHeader({ days }: { days?: number }) {
  return (
    <header className="bg-ink text-cream">
      <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 py-2">
        <a href="/" className="flex min-h-11 items-center gap-3 text-lg font-bold">
          <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-gold to-cream text-ink">
            <HugeiconsIcon icon={Key01Icon} className="size-5" aria-hidden="true" />
          </span>
          Berbagi Key
        </a>
        {days !== undefined && (
          <p className="text-right text-xs tabular-nums">
            {days > 0 ? `Sisa ${days} hari` : "Periode sudah berakhir"}
          </p>
        )}
      </div>
    </header>
  )
}

export function Intro() {
  return (
    <div className="mx-auto grid max-w-5xl gap-2 px-4 pt-5 pb-4 min-[760px]:pt-8">
      <h1 className="text-2xl leading-[1.15] font-bold tracking-[-0.02em] min-[760px]:text-4xl">
        Saling berbagi key Nusuk&nbsp;Challenge
      </h1>
      <p className="max-w-[70ch] text-xs text-muted-foreground">
        {DISCLAIMER} Cek ketentuan di aplikasi Nusuk.
      </p>
    </div>
  )
}
