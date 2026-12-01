import { createFileRoute } from "@tanstack/react-router"
import { DISCLAIMER } from "../components/site-header"

export const Route = createFileRoute("/privasi")({
  head: () => ({ meta: [{ title: "Privasi | Berbagi Key" }] }),
  component: Privacy,
})

function Privacy() {
  return (
    <main className="mx-auto grid max-w-[65ch] gap-4 px-5 py-8">
      <a href="/" className="inline-flex min-h-11 items-center underline">
        Kembali ke beranda
      </a>
      <h1 className="text-3xl">Privasi</h1>
      <p>{DISCLAIMER}</p>
      <h2 className="text-2xl">Data yang diproses</h2>
      <ul className="list-disc pl-5">
        <li>Key yang kamu kirim dan nama tampilan bila kamu mengisinya.</li>
        <li>
          Sidik acak (hash) dari alamat IP untuk membatasi spam dan menghitung laporan.
          Alamat IP mentah tidak kami simpan.
        </li>
        <li>Riwayat key yang sudah kamu pakai, disimpan di browser perangkatmu saja.</li>
      </ul>
      <p>Lalu lintas situs ini diteruskan lewat Cloudflare.</p>
      <h2 className="text-2xl">Berapa lama disimpan</h2>
      <ul className="list-disc pl-5">
        <li>Hash alamat IP dihapus setelah 7 hari.</li>
        <li>Cadangan database disimpan paling banyak 7 salinan.</li>
        <li>Semua data key dihapus 30 hari setelah periode berakhir.</li>
      </ul>
      <h2 className="text-2xl">Meminta key dihapus</h2>
      <p>Hubungi pengelola situs ini dan sebutkan key yang ingin dihapus.</p>
    </main>
  )
}
