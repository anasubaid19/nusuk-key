const STEPS = [
  "Buka aplikasi Nusuk, lalu masuk ke menu Challenge.",
  "Cari pilihan untuk membagikan key, lalu salin key, link, atau pesannya.",
  "Kembali ke sini, tekan Tempel, lalu Kirim key.",
]

export function ShareGuide() {
  return (
    <ol className="grid gap-3" aria-label="Cara membagikan key">
      {STEPS.map((step, index) => (
        <li key={step} className="flex gap-3">
          <span
            aria-hidden="true"
            className="grid size-7 shrink-0 place-items-center rounded-full bg-gold text-sm font-bold text-ink"
          >
            {index + 1}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  )
}
