# Desain: situs berbagi key Nusuk Challenge (versi 1)

Tanggal: 1 Desember 2026. Ukuran: proyek. Sumber kebutuhan: `NUSUK_KEYS_WEBSITE_HANDOFF.md`.
Bila dokumen ini berbeda dari handoff, dokumen ini yang berlaku.

Tanda **(usulan)** = keputusan penyusun dokumen yang belum dibahas satu per satu; silakan dikoreksi.

## Maksud
Direktori berbahasa Indonesia tempat peserta Nusuk Challenge saling berbagi key, bernuansa Islami,
mudah dipakai di ponsel maupun desktop. Bukan situs resmi Nusuk.

## Tujuan
- Pengunjung mengambil satu key (buka atau salin), dan bisa ganti key bila ditolak.
- Pemilik key mengirim key tanpa akun dan tanpa data sensitif.
- Giliran adil: tidak ada key yang dikunci di atas.
- Tayang dalam hitungan hari (periode yang beredar berakhir 20 Desember 2026).

## Bukan tujuan (versi 1)
Akun pengunjung, sinkron riwayat antar perangkat, bahasa lain, statistik pengunjung.

## Anti-tujuan
Menyerupai situs resmi atau halaman login Nusuk; menjanjikan key valid atau menang; iklan atau
promosi berbayar; menyalin key, teks, atau desain situs referensi.

## Pendekatan yang dipertimbangkan
1. **Bun + SQLite (`bun:sqlite`) di VPS milik pemilik** (dipilih): Docker dan cloudflared sudah
   terpasang, sesuai CLAUDE.md. Pemilik mengurus backup dan server.
2. Cloudflare Workers + D1: tanpa server, tetapi VPS yang sudah ada jadi tidak terpakai. Sempat
   dipilih, lalu diganti.
3. Vercel + Supabase: dua layanan untuk situs sekecil ini.

## Keputusan pemilik
- Key baru **langsung tampil** (tanpa antrean persetujuan; sengaja menyimpang dari saran handoff).
- Bun + SQLite di VPS, Docker, dipublikasikan lewat cloudflared.
- TanStack Start, shadcn/ui, Hugeicons, Biome.
- Skill saat membangun: taste (`design-taste-frontend`/`ui-taste`), `antislop`, `better-interface`,
  `caveman`, `ponytail`, dan skill relevan lain. `ponytail` belum terpasang; pasang hanya setelah
  pemilik mengiyakan.
- Nuansa Islami dan mudah dipakai.
- Info rujukan: daftar di bagian "Isi halaman".

## Tampilan
Perubahan terakhir dari pemilik (menggantikan versi profesional navy dan mockup Islami):
- Warna dari gambar yang diberikan pemilik: tinta `#0c1014`, emas `#e2a82b`, krem `#fcf6e6`. Emas hanya
  sebagai latar tombol dengan teks tinta. Logo Nusuk **tidak** dipakai agar tidak dikira situs resmi.
- Huruf Geist dan Geist Mono, di-host sendiri. Komponen shadcn/ui, ikon Hugeicons.
- Dua tab besar: "Ambil key" dan "Bagikan key" (`/?tab=bagikan`).
- Tab Bagikan memuat tiga langkah, tombol "Tempel", dan konfirmasi "Key terbaca".
- Desktop: tab di kiri, informasi di kanan. Ponsel: satu kolom. Tombol menempel di bawah layar dihapus.
- Teks isi minimal 16px (catatan kecil 14px), tombol minimal 44px, fokus terlihat, kontras WCAG AA.

## Isi halaman
Semua ditulis ulang dengan kalimat sendiri.
- Kartu key: kode, nama pembagi (kosong = "Hamba Allah"), **Buka di Nusuk**, **Salin key**,
  "Tidak diterima? Coba key lain", "Laporkan key".
- "Key lainnya": 5 key, tombol "Lihat lagi" **(usulan jumlah)**.
- Apa itu Nusuk Challenge: kuis pengetahuan Islam di aplikasi Nusuk (Al-Qur'an, sirah, Makkah, Madinah).
- Apa itu key: disebut satu per hari, dapat bertambah lewat berbagi.
- Cara pakai: unduh aplikasi Nusuk, masuk, buka menu Challenge, pakai key; bila ditolak coba yang lain;
  bagikan key sendiri.
- Waspada penipuan: tidak ada biaya; jangan berikan OTP atau kata sandi.
- Jawaban benar tidak berarti pasti menang; pemenang diundi.
- Hadiah dalam satu kalimat: umrah untuk pemenang dan satu pendamping. Tanpa angka paket.
- Periode dan sisa hari, disertai "cek ketentuan di aplikasi Nusuk". Setelah lewat, tampil
  "periode sudah berakhir". Tanggal disimpan sebagai konfigurasi.
- Dekat judul dan dekat formulir: "Situs komunitas ini tidak berafiliasi dengan Nusuk. Validasi key
  dilakukan oleh aplikasi Nusuk."
- Halaman Privasi.

Informasi tentang periode, hadiah, dan key harian **belum terkonfirmasi sumber resmi**.

## Perilaku
### Kirim key
- Menerima key, link Nusuk, atau pesan utuh; ambil pola pertama `NG-` + 8 huruf/angka.
- Awalan ditulis `NG-`; **8 karakter sesudahnya tidak diubah huruf besar/kecilnya**.
- Unik di database, peka huruf besar/kecil **(usulan)**. Insert atomik.
- Nama opsional, maks 30 karakter, ditolak bila berisi link atau 6 digit berurutan **(usulan)**.
- Pesan: "Key berhasil dikirim" atau "Key ini sudah ada". Tidak pernah "valid".
- Key berstatus `removed` atau `hidden` tidak bisa dikirim ulang.
- Setelah berhasil: tombol bagikan ke WhatsApp berisi ajakan dan alamat situs.

### Giliran
- Tiga kelompok (diubah pemilik; semula acak murni):
  1. Baru: kiriman situs yang belum `PRIORITY_USES` (10) kali dipakai, paling sedikit lebih dulu.
  2. Hangat: `WARM_SIZE` (100) kiriman situs terbaru yang jatahnya habis, diacak.
  3. Lama: sisanya, termasuk semua key impor (`source = 'import'`), diacak.
  Dari setiap enam tempat, lima diisi kelompok 1 lalu 2, satu diisi kelompok 3. Kelompok kosong
  digantikan kelompok lain.
- Key yang sudah dipakai browser ini (disimpan di localStorage) tidak ditawarkan lagi; key kiriman
  sendiri juga tidak. Setelah disalin atau dibuka, tombol key itu langsung terkunci ("Sudah disalin") dan
  tersedia "Ambil key berikutnya". Bila habis, tidak ada opsi menampilkan ulang, hanya "Cek key baru".
- Batasan ini per browser: perangkat lain, mode penyamaran, atau data browser yang dihapus mulai dari nol.
- "Buka" dan "Salin" menambah hitungan pemakaian, maksimal sekali per pengunjung per key per hari.
- "Coba key lain" dan "Laporkan key" tidak menambah hitungan; key itu diingat di browser dan tidak
  ditawarkan lagi, termasuk setelah halaman dimuat ulang (diubah pemilik; semula hanya per sesi).
- Key di kartu utama tetap sama setelah dimuat ulang sampai disalin, dibuka, atau dilewati.

### Buka dan salin
- "Buka di Nusuk": `https://services.nusuk.sa/app?p=27&id=<key>`. Pola ini diamati di situs referensi
  dan **belum diuji**; wajib diuji pemilik di ponsel sebelum tayang. Bila gagal, tombol dimatikan lewat
  konfigurasi dan "Salin key" menjadi tombol utama.
- Salin punya cadangan bila clipboard ditolak (kode terpilih untuk disalin manual).

### Lapor
- 3 laporan dari pengunjung berbeda menyembunyikan key. Satu pengunjung satu laporan per key.
- Tanpa isian alasan di versi 1 **(usulan)**.

### Anti-spam **(usulan angka)**
- Kirim: 10 per jam per pengunjung (longgar karena banyak operator seluler berbagi IP).
- Lapor: 20 per jam. API baca dibatasi, maks 20 key per permintaan.
- Honeypot di formulir. Tanpa CAPTCHA di versi 1.
- Pengunjung dikenali dari HMAC alamat IP dengan rahasia server; IP mentah tidak disimpan; hash
  dihapus setelah 7 hari.

### Admin
Satu halaman `/admin`, kata sandi diambil dari environment server, sesi cookie HttpOnly + Secure +
SameSite=Strict, percobaan masuk dibatasi. Bisa mencari, menyembunyikan, memulihkan (laporan direset),
dan menghapus key (status `removed`).

### State dan galat
Loading, kosong ("Belum ada key... Kamu bisa menjadi orang pertama yang membagikannya."), sukses, galat
dengan tombol coba lagi. Key ditolak: "Key ini mungkin sudah digunakan atau tidak lagi tersedia."

## Data
- `keys`: id, code (unik), display_name, status (`published`|`hidden`|`removed`), use_count,
  report_count, created_at, published_at.
- `key_reports`: id, key_id, visitor_hash, created_at. Unik (key_id, visitor_hash).
- Hash pemakaian dan pembatasan: berkedaluwarsa, dibersihkan terjadwal.
- Seluruh data key dihapus 30 hari setelah periode berakhir **(usulan)**.

## Teknis dan batasan
- TanStack Start (React 19, TypeScript), dibangun dengan Vite. Ini menyimpang dari "jangan pakai
  vite" di CLAUDE.md karena framework pilihan pemilik membutuhkannya.
- Bun sebagai runtime, package manager, dan tes (`bun test`). Database `bun:sqlite`, mode WAL.
- shadcn/ui disesuaikan dengan warna dan bentuk mockup; ikon Hugeicons (set gratis). Biome untuk lint
  dan format.
- Jaga ukuran JS halaman utama; target di bawah 150 kB gzip **(usulan)**.
- Query berparameter; semua isian pengguna ditampilkan sebagai teks; CSP dan header keamanan.
- Tidak ada skrip pihak ketiga.
- Nama sementara "Berbagi Key" **(usulan)**.

## Deploy
- Satu container aplikasi lewat Docker Compose, berjalan sebagai pengguna non-root, restart otomatis.
- File database di volume Docker, bukan di dalam image.
- Akses publik hanya lewat Cloudflare Tunnel; port aplikasi tidak dibuka ke internet (jaringan Docker
  bersama, atau hanya `127.0.0.1` bila cloudflared berjalan di host).
- IP pengunjung dibaca dari header `CF-Connecting-IP`; ini hanya aman karena tidak ada jalur lain ke
  aplikasi.
- Rahasia (kata sandi admin, kunci HMAC) dari environment, tidak masuk repositori atau image.
- Backup harian database dengan cara yang aman untuk SQLite aktif, simpan 7 salinan **(usulan)**.
  Backup ikut dihapus sesuai kebijakan retensi.
- Pembersihan hash kedaluwarsa dijadwalkan di dalam aplikasi.
- Memerlukan domain yang sudah dikelola di akun Cloudflare.

## Selesai bila
Kriteria MVP di handoff terpenuhi (kecuali antrean moderasi), diuji di lebar 320, 375, 768, 1024, 1440,
dan tombol Buka serta Salin diuji di ponsel asli.

## Diserahkan ke pembangun
Struktur berkas, rute API, cara teknis rate limit, query giliran, kerangka tes.
