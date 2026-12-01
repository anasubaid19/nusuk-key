const STEPS = [
  "Unduh aplikasi Nusuk dari toko aplikasi di ponselmu, lalu masuk.",
  "Buka menu Challenge di dalam aplikasi.",
  "Ambil key di halaman ini: tekan Buka di Nusuk, atau salin lalu tempel di aplikasi.",
  "Kalau tidak diterima, kembali ke sini dan coba key lain.",
  "Bagikan key milikmu supaya peserta lain terbantu.",
]

export function HowTo() {
  return (
    <section
      id="cara"
      aria-labelledby="cara-judul"
      className="rounded-xl border bg-card p-5"
    >
      <h2 id="cara-judul" className="mb-3 text-2xl">
        Cara pakai
      </h2>
      <ol className="grid gap-3">
        {STEPS.map((step, index) => (
          <li key={step} className="flex gap-3">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-lg bg-deep font-extrabold text-white"
            >
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
