import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const STEPS = [
  "Unduh aplikasi Nusuk dari toko aplikasi di ponselmu, lalu masuk.",
  "Buka menu Challenge di dalam aplikasi.",
  "Ambil key di halaman ini: tekan Buka di Nusuk, atau salin lalu tempel di aplikasi.",
  "Kalau tidak diterima, kembali ke sini dan coba key lain.",
  "Bagikan key milikmu supaya peserta lain terbantu.",
]

export function HowTo() {
  return (
    <Card id="cara">
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg leading-[1.3] font-bold">Cara pakai</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="grid gap-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold"
              >
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
