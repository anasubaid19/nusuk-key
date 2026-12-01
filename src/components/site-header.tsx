export const DISCLAIMER =
  "Situs komunitas ini tidak berafiliasi dengan Nusuk. Validasi key dilakukan oleh aplikasi Nusuk."

export function SiteHeader({ days }: { days: number }) {
  return (
    <header className="khatam px-5 pt-4 pb-28 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-3">
          <p className="font-extrabold">Berbagi Key</p>
          <a href="#cara" className="inline-flex min-h-11 items-center underline">
            Cara pakai
          </a>
        </div>
        <div className="mx-auto max-w-[46ch] text-center">
          <h1 className="mt-2 text-[clamp(1.75rem,3.6vw,2.4rem)]">
            Saling berbagi key, saling membantu
          </h1>
          <p className="mt-1">
            Pakai satu key dari peserta lain di aplikasi Nusuk, lalu bagikan key milikmu.
          </p>
          <p className="mt-3 text-sm text-white/85">{DISCLAIMER}</p>
          <p className="mt-2 text-sm font-semibold">
            {days > 0
              ? `Sisa ${days} hari. Cek ketentuan di aplikasi Nusuk.`
              : "Periode sudah berakhir."}
          </p>
        </div>
      </div>
    </header>
  )
}
