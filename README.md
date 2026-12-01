# Berbagi Key

Situs komunitas untuk saling berbagi key Nusuk Challenge. Tidak berafiliasi dengan Nusuk.

## Menjalankan di laptop

```bash
bun install
cp .env.example .env   # isi HMAC_SECRET dan ADMIN_PASSWORD
bun run dev            # http://localhost:3000
bun test
```

## Pengaturan (.env)

| Nama | Isi |
|---|---|
| `HMAC_SECRET` | wajib, minimal 32 karakter: `openssl rand -hex 32` |
| `ADMIN_PASSWORD` | wajib, minimal 12 karakter |
| `SITE_ORIGIN` | alamat persis situs, misalnya `https://key.domainmu.com`. Kiriman dari alamat lain ditolak. |
| `CHALLENGE_START`, `CHALLENGE_END` | tanggal periode (YYYY-MM-DD) |
| `NUSUK_OPEN_ENABLED` | `false` untuk menyembunyikan tombol "Buka di Nusuk" |
| `PRIORITY_USES` | jatah pemakaian yang didahulukan untuk kiriman baru (bawaan 10) |
| `WARM_SIZE` | kiriman terbaru yang tetap sering tampil setelah jatahnya habis (bawaan 100) |
| `DATABASE_PATH`, `PORT` | sudah diatur oleh `compose.yaml` di server |

## Deploy ke VPS dengan Docker

```bash
git clone https://github.com/anasubaid19/nusuk-key.git
cd nusuk-key
cp .env.example .env && chmod 600 .env
openssl rand -hex 32   # untuk HMAC_SECRET
openssl rand -hex 16   # untuk ADMIN_PASSWORD
nano .env              # isi keduanya, dan SITE_ORIGIN=https://domainmu
docker compose up -d --build
docker compose ps      # tunggu sampai "healthy"
```

Port di server hanya dibuka ke `127.0.0.1:3000`. Bila port 3000 sudah dipakai, tambahkan
`APP_PORT=3200` di `.env`.

Di Cloudflare Tunnel, tambahkan public hostname:

- cloudflared di host: service `http://localhost:3000` (atau nilai `APP_PORT`)
- cloudflared container: service `http://app:3000` (lihat komentar di `compose.yaml`)

Jangan buka port aplikasi ke internet. IP pengunjung dibaca dari header `CF-Connecting-IP`,
yang hanya bisa dipercaya bila satu-satunya jalan masuk adalah tunnel.

Perbarui ke versi terbaru:

```bash
git pull && docker compose up -d --build
```

Data tersimpan di volume `nk-data`. `docker compose down` aman, tetapi `docker compose down -v`
**menghapus semua data**.

Admin: `https://alamatmu/admin`.

## Urutan tampil

Dari enam key yang dilihat pengunjung, lima diisi kiriman situs ini dan satu diisi key lama.
Kiriman baru didahulukan sampai `PRIORITY_USES` kali dipakai, lalu `WARM_SIZE` kiriman terbaru
tetap sering tampil. Sisanya, termasuk key impor, jarang.

Key yang diimpor massal harus ditandai `source = 'import'`, kalau tidak dianggap kiriman baru.
Contoh untuk impor yang masuk pada satu menit tertentu (waktu WIB):

```bash
docker compose exec -T app bun -e 'import {Database} from "bun:sqlite"; const db=new Database("/data/app.db"); console.log(db.run("UPDATE keys SET source=? WHERE strftime(?, created_at/1000, ?, ?)=?", ["import","%d-%m %H:%M","unixepoch","+7 hours","DD-MM HH:MM"]).changes)'
```

## Backup dan pemulihan

Aplikasi menyalin database tiap hari ke `/data/backups` (7 salinan). Salinan ini masih di VPS
yang sama; salin ke tempat lain bila perlu.

```bash
docker compose exec app ls /data/backups
docker compose stop app
docker compose run --rm app sh -c 'cp /data/backups/NAMA.db /data/app.db && rm -f /data/app.db-wal /data/app.db-shm'
docker compose start app
```

30 hari setelah `CHALLENGE_END`, semua key dan backup dihapus otomatis.

## Sebelum tayang

- [ ] Tombol "Buka di Nusuk" diuji di ponsel asli dan benar mengisi key.
- [ ] "Salin key" diuji di Android dan iPhone, termasuk dari browser di dalam WhatsApp.
- [ ] Tanggal periode dicek di aplikasi Nusuk.
- [ ] Kontak untuk permintaan penghapusan diisi di halaman Privasi (`src/routes/privasi.tsx`).
- [ ] `SITE_ORIGIN` sama dengan domain final.
