# Berbagi Key (Nusuk Keys v1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Situs berbahasa Indonesia untuk saling berbagi key Nusuk Challenge, jalan di VPS pemilik.

**Architecture:** Satu aplikasi TanStack Start di Bun. Logika ada di modul server murni (`src/server/*`) yang menerima `Database` sebagai argumen sehingga bisa dites dengan `bun:sqlite` in-memory; route hanya meneruskan `Request`. Docker Compose di belakang Cloudflare Tunnel.

**Tech Stack:** TanStack Start 1.170 (React 19, Vite), Bun 1.3.14, `bun:sqlite`, Tailwind + shadcn/ui, `@hugeicons/react` + `@hugeicons/core-free-icons`, Biome, `bun test`.

**Spec:** `docs/superpowers/specs/2026-12-01-nusuk-keys-design.md`
**Mockup acuan:** `docs/superpowers/mockups/islami-v1.html`

## Global Constraints

- Semua teks antarmuka berbahasa Indonesia, nada hangat dan sederhana. Dilarang: "pasti valid", "jamin menang", "resmi" (kecuali menyangkal afiliasi atau menyebut aplikasi Nusuk), "terbaik", "key tanpa batas".
- Teks wajib, dekat judul dan dekat formulir: "Situs komunitas ini tidak berafiliasi dengan Nusuk. Validasi key dilakukan oleh aplikasi Nusuk."
- Jangan meminta atau menyimpan kata sandi Nusuk, OTP, identitas, data perjalanan, atau pembayaran. IP mentah tidak disimpan dan tidak dicatat ke log.
- Format key: `NG-` + 8 alfanumerik. Awalan ditulis `NG-`; huruf besar/kecil 8 karakter sesudahnya tidak diubah.
- Warna: deep `#173a6a`, tile `#137c8b`, stone `#f4f7f6`, ink `#14233b`, muted `#4a5a73`, brass `#e9b44c` (hiasan saja). Judul Amiri, teks Plus Jakarta Sans, di-host sendiri.
- Teks isi ≥16px, target sentuh ≥44px, fokus terlihat, reduced-motion dihormati, WCAG AA, tanpa gulir horizontal di 320px, satu kolom di bawah 760px.
- Tanpa ayat atau kaligrafi. Tanpa skrip pihak ketiga, iklan, atau analitik.
- Tidak menyalin key, teks, atau desain dari situs referensi. Data awal kosong; tes memakai key karangan.
- JS halaman utama < 150 kB gzip.
- Query selalu berparameter. File ≤800 baris, fungsi kecil, tanpa `console.log` debug.
- Skill: tugas UI memuat `design-taste-frontend` atau `ui-taste`, `antislop-ui`, `antislop-copywriting`, `antislop-layoutmobile`; semua kode memuat `antislop-code`; peninjauan UI memakai `better-interface`; percakapan memakai `caveman` bila pemilik memintanya aktif. `ponytail` hanya setelah pemilik menyetujui pemasangannya.
- Sebelum menulis API TanStack/shadcn/Hugeicons, cek dokumentasi terbaru dengan `ctx7`.
- Perintah dijalankan dengan Bun (`bun`, `bunx --bun`).

## Keputusan tambahan rencana ini (tidak ada di spec, boleh dikoreksi)

- Batas baca `next` 600/jam, pemakaian 120/jam, login admin 5 per 15 menit.
- Setelah periode berakhir, kirim key ditutup.
- Kartu key tidak langsung berganti setelah "Buka"/"Salin"; pengguna menekan "Coba key lain".
- Sesi admin berlaku 12 jam.
- Backup dibuat di dalam aplikasi dengan `VACUUM INTO`; salinan ke luar VPS tidak termasuk v1.

## Review Focus

1. Pesan ajakan utuh, link ter-encode, atau tanda hubung yang diubah ponsel (`–`) → key tetap terbaca (Task 2).
2. Pengunjung IPv6 yang berganti alamat dalam satu /64 → tetap dihitung satu pengunjung (Task 4).
3. `localStorage` diblokir atau isinya rusak (browser dalam WhatsApp) → situs tetap bisa dipakai (Task 7).
4. Body bukan JSON, terlalu besar, atau salah tipe → 400/413/415, bukan 500 (Task 5).
5. Semua key sudah dipakai berbeda dari belum ada key → pesan berbeda (Task 3 dan 7).

## File Structure

```
server.ts                  produksi: static dist/client + handler Start + jadwal harian
src/lib/key.ts             parsing key, nama, link Nusuk, pesan WhatsApp
src/lib/used-store.ts      riwayat di browser
src/lib/api-client.ts      panggilan fetch
src/lib/period.ts          sisa hari
src/server/config.ts       baca environment
src/server/db.ts           buka database + skema
src/server/keys.ts         kirim, giliran, pakai, lapor
src/server/limits.ts       hash pengunjung, rate limit
src/server/maintenance.ts  bersih-bersih, retensi, backup
src/server/http.ts         guard request, respons, IP
src/server/public-api.ts   handler publik
src/server/admin.ts        sesi + aksi admin
src/routes/                index, privasi, admin, api/*
src/components/            site-header, key-card, key-list, share-form, how-to, safety-notes
tests/                     *.test.ts mengikuti modul
Dockerfile, compose.yaml, .env.example, README.md
```

---

### Task 1: Kerangka proyek dan bukti `bun:sqlite` jalan di build produksi

**Files:** Create: kerangka TanStack Start di root, `biome.json`, `.gitignore`, `.env.example`, `server.ts`, `src/server/config.ts`, `src/server/db.ts`, `src/routes/api/health.ts`, `tests/db.test.ts`

**Interfaces — Produces:**
- `type Config = { databasePath: string; hmacSecret: string; adminPassword: string; siteOrigin: string; challengeStart: string; challengeEnd: string; nusukOpenEnabled: boolean; port: number }`
- `loadConfig(env: Record<string, string | undefined>): Config` (throw bila `HMAC_SECRET` <32, `ADMIN_PASSWORD` <12, atau `SITE_ORIGIN` kosong)
- `openDb(path: string): Database` (membuat skema bila belum ada, `journal_mode=WAL`, `foreign_keys=ON`)
- `getContext(): { db: Database; config: Config }` (singleton) di `db.ts`

Env: `DATABASE_PATH` (default `./data/app.db`), `HMAC_SECRET`, `ADMIN_PASSWORD`, `SITE_ORIGIN`, `CHALLENGE_START=2026-11-01`, `CHALLENGE_END=2026-12-20`, `NUSUK_OPEN_ENABLED=true`, `PORT=3000`.

Skema:
```sql
keys(id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, display_name TEXT,
  status TEXT NOT NULL CHECK(status IN ('published','hidden','removed')),
  use_count INTEGER NOT NULL DEFAULT 0, report_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, published_at INTEGER)
key_reports(id INTEGER PRIMARY KEY, key_id INTEGER NOT NULL REFERENCES keys(id) ON DELETE CASCADE,
  visitor_hash TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(key_id, visitor_hash))
key_uses(key_id INTEGER NOT NULL REFERENCES keys(id) ON DELETE CASCADE, visitor_hash TEXT NOT NULL,
  day TEXT NOT NULL, PRIMARY KEY(key_id, visitor_hash, day))
rate_hits(bucket TEXT NOT NULL, visitor_hash TEXT NOT NULL, created_at INTEGER NOT NULL)
admin_sessions(token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)
-- index: keys(status, use_count), rate_hits(bucket, visitor_hash, created_at)
```

- [ ] **Step 1:** `git init`. Scaffold di folder sementara (`bunx --bun shadcn@latest init -t start`; cek `ctx7` untuk flag), lalu pindahkan ke root tanpa menimpa `docs/` dan handoff. `.gitignore` memuat `node_modules`, `dist`, `data`, `.env`, `.superpowers`. Pasang Biome (`@biomejs/biome`), script: `dev`, `build`, `start` (`bun run server.ts`), `test` (`bun test`), `check` (`biome check .`). Hapus ESLint/Prettier bila ikut terpasang.
- [ ] **Step 2:** Tes `tests/db.test.ts`: `openDb(":memory:")` memiliki kelima tabel; insert dua `code` yang sama → throw; `NG-abcdefgh` dan `NG-ABCDEFGH` keduanya masuk; `loadConfig` throw untuk secret pendek.
- [ ] **Step 3:** `bun test` → FAIL (modul belum ada).
- [ ] **Step 4:** Tulis `config.ts`, `db.ts`.
- [ ] **Step 5:** `bun test` → PASS.
- [ ] **Step 6:** Tulis `server.ts` mengikuti panduan Bun di dokumentasi hosting TanStack Start (aset `dist/client`, sisanya ke `handler.fetch`) dan route `GET /api/health` → `{"ok":true}` setelah `SELECT 1`. Pastikan Vite mengeksternalkan `bun:*`.
- [ ] **Step 7:** `bun run build && bun run start`, lalu `curl -s localhost:3000/api/health` → `{"ok":true}`; ulangi dengan `bun run dev`. Bila `bun:sqlite` gagal di salah satunya, berhenti dan laporkan.
- [ ] **Step 8:** `bun run check` bersih. Commit `chore: scaffold TanStack Start on Bun with SQLite`.

### Task 2: Parsing key dan nama

**Files:** Create: `src/lib/key.ts`, `tests/key.test.ts`

**Interfaces — Produces:**
- `extractKey(input: string): string | null`
- `cleanName(input: string | undefined): { ok: true; name: string | null } | { ok: false }`
- `nusukLink(code: string): string` → `https://services.nusuk.sa/app?p=27&id=` + `encodeURIComponent(code)`
- `whatsappLink(code: string, siteOrigin: string): string`

- [ ] **Step 1: Tes**

```ts
expect(extractKey("  ng-aB3dE6gH ")).toBe("NG-aB3dE6gH")
expect(extractKey("https://services.nusuk.sa/app?p=27&id=NG-aB3dE6gH")).toBe("NG-aB3dE6gH")
expect(extractKey("https%3A%2F%2Fx%3Fid%3DNG-aB3dE6gH")).toBe("NG-aB3dE6gH")
expect(extractKey("Bantu saya ya, key: NG–aB3dE6gH 🤲")).toBe("NG-aB3dE6gH") // en dash
expect(extractKey("NG-aB3dE6gH dan NG-zzzzzzzz")).toBe("NG-aB3dE6gH")
expect(extractKey("NG-aB3dE6gHx")).toBeNull()
expect(extractKey("NG-abc")).toBeNull()
expect(extractKey("100% NG-aB3dE6gH")).toBe("NG-aB3dE6gH") // decode gagal tidak boleh throw
expect(cleanName("  Muh.Ali  ")).toEqual({ ok: true, name: "Muh.Ali" })
expect(cleanName("")).toEqual({ ok: true, name: null })
expect(cleanName("a".repeat(31)).ok).toBe(false)
expect(cleanName("cek www.situs.com").ok).toBe(false)
expect(cleanName("wa 0812-3456-78").ok).toBe(false)
expect(cleanName("A‮b\u0000")).toEqual({ ok: true, name: "Ab" })
```
Tambahan: `whatsappLink` berawalan `https://wa.me/?text=` dan teks ter-decode memuat key serta `siteOrigin`.

- [ ] **Step 2:** `bun test tests/key.test.ts` → FAIL.
- [ ] **Step 3:** Implementasi. Tanda hubung yang diterima: `-` dan U+2010–U+2015. Panjang nama dihitung per code point.
- [ ] **Step 4:** `bun test tests/key.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: parse keys and contributor names`.

### Task 3: Repository key

**Files:** Create: `src/server/keys.ts`, `tests/keys.test.ts`

**Interfaces — Consumes:** `openDb`. **Produces:**
- `type PublicKey = { id: number; code: string; name: string | null }`
- `submitKey(db, code: string, name: string | null, now: number): { status: "created"; id: number } | { status: "duplicate" }`
- `nextKeys(db, exclude: number[], limit: number): { keys: PublicKey[]; totalPublished: number }` (limit dijepit 1..20)
- `recordUse(db, keyId: number, visitorHash: string, now: number): boolean`
- `reportKey(db, keyId: number, visitorHash: string, now: number): "recorded" | "already" | "not_found"`
- `REPORT_THRESHOLD = 3`

- [ ] **Step 1: Tes**
  - kirim → `created`; kirim lagi → `duplicate`, jumlah baris tetap 1; kirim kode milik baris `removed` → `duplicate`.
  - `nextKeys` mengurutkan `use_count` terkecil dulu; seri diacak (dalam 50 panggilan atas 5 key bernilai sama, posisi pertama tidak selalu id yang sama).
  - `exclude` tidak ikut; semua di-exclude → `keys: []`, `totalPublished: n`; database kosong → `totalPublished: 0`.
  - `limit` 999 → maksimal 20; hasil tidak memuat kolom lain selain `id, code, name`.
  - `recordUse` dua kali pengunjung+hari sama → `use_count` 1; hari berikutnya → 2; key `hidden` → `false`.
  - tiga hash berbeda → status `hidden` dan hilang dari `nextKeys`; hash sama dua kali → `already`.
- [ ] **Step 2:** `bun test tests/keys.test.ts` → FAIL.
- [ ] **Step 3:** Implementasi. Insert atomik `ON CONFLICT(code) DO NOTHING`; exclude lewat `json_each(?)`; `ORDER BY use_count, random()`; lapor dalam satu transaksi; `day` = tanggal UTC.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: key rotation, usage and reports`.

### Task 4: Pengunjung, rate limit, pemeliharaan

**Files:** Create: `src/server/limits.ts`, `src/server/maintenance.ts`, `tests/limits.test.ts`, `tests/maintenance.test.ts`; Modify: `server.ts`

**Interfaces — Produces:**
- `visitorHash(ip: string, secret: string): string` (HMAC-SHA256 hex; IPv6 dipotong ke /64, IPv4-mapped diperlakukan sebagai IPv4)
- `type Bucket = "submit" | "report" | "next" | "use" | "login"`
- `allow(db, bucket: Bucket, hash: string, now: number): boolean`; batas: submit 10/3600s, report 20/3600s, next 600/3600s, use 120/3600s, login 5/900s
- `runCleanup(db, config: Config, now: number): void`
- `runBackup(db, dir: string, now: number, keep?: number): string` (default 7)

Retensi: `rate_hits` >1 jam, `key_reports` dan `key_uses` >7 hari, sesi kedaluwarsa. Mulai `CHALLENGE_END` + 30 hari: hapus semua `keys` dan semua berkas backup.

- [ ] **Step 1: Tes**
  - `visitorHash("2001:db8:1:2::1", s) === visitorHash("2001:db8:1:2:ffff:1:2:3", s)`; `/64` berbeda → beda; `::ffff:1.2.3.4` = `1.2.3.4`; hasil tidak memuat IP.
  - percobaan ke-11 `submit` dalam sejam → `false`; setelah 3601 detik → `true`; bucket lain tidak terpengaruh.
  - `runCleanup`: baris 8 hari hilang, 6 hari tetap, `report_count` tidak berubah; pada 2027-01-20 `keys` kosong.
  - `runBackup` 9 kali → tersisa 7 berkas, berkas terbaru bisa dibuka dan berisi key.
- [ ] **Step 2:** `bun test` → FAIL pada tes baru.
- [ ] **Step 3:** Implementasi. Backup `VACUUM INTO`. Di `server.ts`: jalankan cleanup tiap jam; backup tiap 24 jam ke `<dir database>/backups`, dilewati setelah tanggal retensi; galat dicatat tanpa menjatuhkan server.
- [ ] **Step 4:** `bun test` → PASS.
- [ ] **Step 5:** Commit `feat: rate limiting, retention and backups`.

### Task 5: API publik

**Files:** Create: `src/server/http.ts`, `src/server/public-api.ts`, `src/routes/api/keys.ts`, `src/routes/api/keys.next.ts`, `src/routes/api/keys.$id.use.ts`, `src/routes/api/keys.$id.report.ts`, `tests/public-api.test.ts`; Create: `src/lib/period.ts`, `tests/period.test.ts`

**Interfaces — Consumes:** Task 2–4. **Produces:**
- `type Deps = { db: Database; config: Config; now: () => number }`
- `readJson(req: Request, config: Config, maxBytes: number): Promise<{ ok: true; body: unknown } | { ok: false; res: Response }>`
- `clientIp(req: Request): string` (`CF-Connecting-IP`, bila tidak ada `"unknown"`)
- `daysLeft(end: string, now: number): number` (hari kalender Asia/Jakarta, termasuk hari ini; 0 bila lewat)
- `handleSubmit(req, deps)`, `handleNext(req, deps)`, `handleUse(req, deps, id: string)`, `handleReport(req, deps, id: string)`: `Promise<Response>`

| Route (semua POST) | Body | Sukses |
|---|---|---|
| `/api/keys` | `{ input: string, name?: string, website?: string }` | 201 `{ status:"created", id, code }` / 200 `{ status:"duplicate", code }` |
| `/api/keys/next` | `{ exclude?: number[], limit?: number }` (maks 5000 id, 64 kB) | 200 `{ keys, totalPublished }` |
| `/api/keys/:id/use` | `{}` | 204 |
| `/api/keys/:id/report` | `{}` | 200 `{ status:"recorded" \| "already" }` |

Galat `{ error: string }` berbahasa Indonesia: 400 isian tidak valid ("Format key: NG- lalu 8 huruf atau angka." / "Nama maksimal 30 karakter, tanpa link atau nomor telepon."), 403 Origin salah, 404 key tidak ada, 410 periode berakhir (kirim), 413, 415, 429 "Terlalu sering. Coba lagi nanti.". Honeypot `website` terisi → 201 palsu tanpa menyimpan. Body lain maks 4 kB. Semua respons `Cache-Control: no-store`.

- [ ] **Step 1: Tes** memanggil handler langsung dengan `new Request(...)` dan db in-memory: tiap baris tabel; `{` rusak → 400; `null`, array, `input: 5` → 400; body 5 kB → 413; `text/plain` → 415; Origin lain → 403; kirim ke-11 → 429; `id` = `abc` atau `-1` → 404; honeypot tidak menambah baris; respons tidak pernah memuat `visitor_hash`; pesan sukses/galat tidak memuat kata "valid". `daysLeft("2026-12-20", Date.parse("2026-12-20T16:59:00Z"))` = 1, pada `17:00:00Z` = 0.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementasi; route hanya `server.handlers.POST` yang memanggil handler dengan `getContext()`. Batas body diperiksa dari isi nyata, bukan hanya `Content-Length`.
- [ ] **Step 4:** `bun test` → PASS; `curl` ke server dev untuk `next` → 200.
- [ ] **Step 5:** Commit `feat: public key API`.

### Task 6: Admin

**Files:** Create: `src/server/admin.ts`, `src/routes/api/admin/{login,logout,keys}.ts`, `src/routes/api/admin/keys.$id.ts`, `src/routes/admin.tsx`, `tests/admin.test.ts`

**Interfaces — Produces:** `handleLogin`, `handleLogout`, `handleAdminList` (GET `?q=&status=&page=`, 50 per halaman), `handleAdminAction` (POST `{ action: "hide" | "restore" | "remove" }`), semua `(req, deps, …) => Promise<Response>`.

Cookie `nk_admin`: acak 32 byte, `HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`; database menyimpan hash-nya. Kata sandi dibandingkan dengan `timingSafeEqual` atas digest. `restore` → `published`, `report_count=0`, laporan key dihapus. `remove` → `removed` (baris tetap).

- [ ] **Step 1: Tes:** sandi salah → 401; percobaan ke-6 → 429 walau benar; tanpa cookie, cookie palsu, atau kedaluwarsa → 401 untuk list dan action; action dengan Origin lain → 403; hide/restore/remove mengubah status seperti di atas; logout membuat cookie lama 401; `q` berisi `%` dicari harfiah.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementasi dan halaman `/admin` (login, cari, filter, tiga aksi, konfirmasi sebelum hapus, `noindex`).
- [ ] **Step 4:** `bun test` → PASS; coba login dan sembunyikan satu key di browser.
- [ ] **Step 5:** Commit `feat: admin moderation`.

### Task 7: Tema dan alur ambil key

**Files:** Create: `src/lib/used-store.ts`, `src/lib/api-client.ts`, `src/components/{site-header,key-card,key-list}.tsx`, `tests/used-store.test.ts`; Modify: `src/styles.css`, `src/routes/__root.tsx`, `src/routes/index.tsx`

**Interfaces — Produces:**
- `createUsedStore(storage: Storage | null): { used(): number[]; mine(): number[]; markUsed(id): void; markMine(id): void; resetUsed(): void }` (kunci `nk-used`, `nk-mine`; paling banyak 5000 id gabungan)
- `copyText(text: string): Promise<boolean>`
- `fetchNext(exclude: number[], limit: number)`, `postSubmit(input, name, website)`, `postUse(id)`, `postReport(id)` mengembalikan `{ ok: true; data } | { ok: false; error: string }`
- Loader `/`: `{ nusukOpenEnabled: boolean; daysLeft: number; siteOrigin: string }`

Copy tetap: judul "Saling berbagi key, saling membantu"; "Key untukmu"; "Hamba Allah"; "Buka di Nusuk"; "Salin key"; "Tidak diterima? Coba key lain"; "Laporkan key"; "Key lainnya"; "Lihat lagi"; kosong: "Belum ada key yang dapat ditampilkan. Kamu bisa menjadi orang pertama yang membagikannya."; habis: "Semua key di sini sudah kamu pakai." + tombol "Tampilkan lagi"; ditolak: "Key ini mungkin sudah digunakan atau tidak lagi tersedia. Coba key berikutnya di aplikasi Nusuk."

- [ ] **Step 1: Tes** `used-store`: storage `null`, `getItem`/`setItem` yang throw, isi `"{rusak"` atau `{"a":1}` → tidak throw, tetap bekerja di memori; id ganda tersimpan sekali; lebih dari 5000 membuang yang terlama.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementasi store dan api-client (`fetch` gagal → "Koneksi bermasalah. Coba lagi.").
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Muat skill UI (Global Constraints). Terapkan token warna ke variabel tema shadcn, font `@fontsource`, ikon Hugeicons, header berpola bintang delapan, kartu lengkung mihrab, 5 key di "Key lainnya". Muat key setelah mount dengan skeleton, `exclude` = `used()` ditambah `mine()` (key sendiri tidak pernah ditawarkan, termasuk setelah "Tampilkan lagi"); galat punya "Coba lagi". "Buka"/"Salin" → `markUsed` + `postUse`. "Coba key lain" → pesan ditolak, ganti key, tidak ditawarkan lagi di sesi itu. Salin gagal → kode ditampilkan terpilih untuk disalin manual. `nusukOpenEnabled=false` → tombol Buka hilang, Salin jadi utama. Umpan balik lewat region `aria-live`.
- [ ] **Step 6:** Verifikasi di browser pada 320, 375, 768, 1024, 1440 dengan data contoh: state loading, kosong, habis, galat; `document.documentElement.scrollWidth <= innerWidth`.
- [ ] **Step 7:** `bun run check`, commit `feat: take-a-key flow`.

### Task 8: Formulir kirim, info, privasi

**Files:** Create: `src/components/{share-form,how-to,safety-notes}.tsx`, `src/routes/privasi.tsx`; Modify: `src/routes/index.tsx`

**Interfaces — Consumes:** `postSubmit`, `extractKey`, `whatsappLink`, `daysLeft`, `createUsedStore`.

- [ ] **Step 1:** Formulir: label terlihat "Key Nusuk" dan "Nama (boleh dikosongkan)", placeholder "Tempel key atau link dari Nusuk", tombol "Kirim key" nonaktif saat mengirim, galat di bawah isian, honeypot `website` tersembunyi dari pembaca layar. Sukses "Key berhasil dikirim" + `markMine` + tombol bagikan WhatsApp; duplikat "Key ini sudah ada". Periode berakhir → formulir diganti "Periode sudah berakhir."
- [ ] **Step 2:** Konten sesuai bagian "Isi halaman" di spec, ditulis sendiri, termasuk dua letak teks non-afiliasi, peringatan penipuan, "Jawaban benar tidak berarti pasti menang; pemenang diundi.", hadiah satu kalimat, sisa hari + "Cek ketentuan di aplikasi Nusuk."
- [ ] **Step 3:** `/privasi`: data yang diproses (key, nama opsional, hash IP sementara, riwayat di browser), masa simpan (7 hari hash, backup 7 salinan, semua dihapus 30 hari setelah periode), cara meminta penghapusan key (kontak dari pemilik; tanyakan sebelum tayang). Sebut bahwa Cloudflare meneruskan lalu lintas.
- [ ] **Step 4:** Ponsel (<760px): tombol menempel "Bagikan key kamu", menghormati safe-area, tidak menutupi isi, tersembunyi saat formulir terlihat.
- [ ] **Step 5:** Browser: kirim key karangan, kirim ulang, kirim format salah; lihat tiga pesan. Cek keyboard saja dan reduced-motion.
- [ ] **Step 6:** `bun run check`, commit `feat: share form, guidance and privacy`.

### Task 9: Header keamanan dan mutu

**Files:** Create: `src/start.ts`, `tests/headers.test.ts`; Modify: `src/server/http.ts`, `src/router.tsx`

**Interfaces — Produces:** `securityHeaders(nonce: string): Record<string, string>`

Header: CSP (`default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=31536000`.

- [ ] **Step 1:** Tes: header di atas ada, nonce masuk ke `script-src`, tidak ada `unsafe-inline` di `script-src`.
- [ ] **Step 2:** FAIL, lalu implementasi lewat request middleware di `src/start.ts` dan `ssr.nonce` di router (cek `ctx7`). PASS.
- [ ] **Step 3:** Build produksi dibuka di browser: konsol tanpa pelanggaran CSP, aplikasi interaktif.
- [ ] **Step 4:** Jumlahkan gzip semua JS yang diminta halaman utama → < 150 kB. Bila lebih, pangkas; bila tetap lebih, laporkan angkanya.
- [ ] **Step 5:** Tinjau dengan `better-interface` dan agen/skill peninjauan keamanan sesuai izin pemilik; perbaiki temuan CRITICAL/HIGH.
- [ ] **Step 6:** `bun test --coverage` (modul `src/lib`, `src/server` ≥80%), commit `feat: security headers and quality pass`.

### Task 10: Docker dan panduan deploy

**Files:** Create: `Dockerfile`, `.dockerignore`, `compose.yaml`, `README.md`

- [ ] **Step 1:** `Dockerfile` multi-stage dari `oven/bun:1.3.14-slim`, user `bun`, `/data` dimiliki `bun`, `HEALTHCHECK` ke `/api/health`. `.dockerignore` memuat `.env`, `data`, `.git`, `.superpowers`, `node_modules`.
- [ ] **Step 2:** `compose.yaml`: service `app`, `restart: unless-stopped`, volume `nk-data:/data`, `DATABASE_PATH=/data/app.db`, `env_file: .env`, port `127.0.0.1:3000:3000` (cloudflared di host). Komentar: bila cloudflared berupa container, hapus `ports` dan sambungkan ke jaringan yang sama.
- [ ] **Step 3:** `docker compose up -d --build` lokal; health `healthy`; kirim satu key; `docker compose down && docker compose up -d`; key masih ada; `docker compose exec app id -u` bukan 0. Bila Docker tidak tersedia, catat sebagai belum diverifikasi.
- [ ] **Step 4:** README: env, membuat secret (`openssl rand -hex 32`), deploy, ingress tunnel ke `http://localhost:3000` atau `http://app:3000`, memulihkan backup, mematikan tombol Buka.
- [ ] **Step 5:** Daftar periksa sebelum tayang di README: link Buka diuji di ponsel asli, Salin diuji di Android dan iPhone, tanggal periode dicek di aplikasi Nusuk, kontak privasi diisi, `SITE_ORIGIN` = domain final.
- [ ] **Step 6:** Commit `feat: container deployment`.

Deploy ke VPS tidak termasuk rencana ini sampai pemilik memberi domain, akses, dan izin.
