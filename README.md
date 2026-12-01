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
| `DATABASE_PATH`, `PORT` | sudah diatur oleh `compose.yaml` di server |

## Deploy ke VPS

1. Salin proyek ke VPS, buat `.env` (`chmod 600 .env`).
2. `docker compose up -d --build`
3. Cek: `docker compose ps` harus `healthy`.
4. Di Cloudflare Tunnel, tambahkan public hostname:
   - cloudflared di host: service `http://localhost:3000`
   - cloudflared container: service `http://app:3000` (lihat komentar di `compose.yaml`)
5. Jangan buka port 3000 ke internet. IP pengunjung dibaca dari header `CF-Connecting-IP`,
   yang hanya bisa dipercaya bila satu-satunya jalan masuk adalah tunnel.

Admin: `https://alamatmu/admin`.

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
