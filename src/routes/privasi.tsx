import { createFileRoute } from "@tanstack/react-router"
import { Card, CardContent } from "@/components/ui/card"
import { DISCLAIMER, SiteHeader } from "../components/site-header"

export const Route = createFileRoute("/privasi")({
  head: () => ({ meta: [{ title: "Privasi | Berbagi Key" }] }),
  component: Privacy,
})

function Privacy() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[70ch] px-4 py-8">
        <Card>
          <CardContent className="grid gap-4">
            <h1 className="text-3xl leading-[1.2] font-bold tracking-[-0.02em]">
              Privasi
            </h1>
            <p>{DISCLAIMER}</p>
            <h2 className="text-xl leading-[1.3] font-bold">Data yang diproses</h2>
            <ul className="list-disc pl-5">
              <li>Key yang kamu kirim dan nama tampilan bila kamu mengisinya.</li>
              <li>
                Sidik acak (hash) dari alamat IP untuk membatasi spam, menghitung laporan,
                dan menghitung berapa kali sebuah key dibuka atau disalin. Alamat IP
                mentah tidak kami simpan.
              </li>
              <li>
                Daftar key yang sudah kamu pakai, lewati, atau kirim, disimpan di browser
                perangkatmu.
              </li>
            </ul>
            <p>Lalu lintas situs ini diteruskan lewat Cloudflare.</p>
            <h2 className="text-xl leading-[1.3] font-bold">Berapa lama disimpan</h2>
            <ul className="list-disc pl-5">
              <li>
                Hash alamat IP dihapus paling lama setelah 8 hari dan tidak ikut dalam
                cadangan.
              </li>
              <li>Cadangan database disimpan paling banyak 7 salinan.</li>
              <li>Semua data key dihapus 30 hari setelah periode berakhir.</li>
            </ul>
            <h2 className="text-xl leading-[1.3] font-bold">Meminta key dihapus</h2>
            <p>Hubungi pengelola situs ini dan sebutkan key yang ingin dihapus.</p>
          </CardContent>
        </Card>
      </main>
    </>
  )
}
