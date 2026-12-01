# Handoff: situs komunitas berbagi key Nusuk

## Ringkasan

Bangun situs komunitas berbahasa Indonesia yang membantu peserta Nusuk Challenge membagikan dan menemukan key. Situs ini adalah direktori kontribusi pengguna, bukan situs resmi Nusuk dan tidak terhubung ke sistem Nusuk.

Tujuan utamanya sederhana:

- Pengunjung dapat menyalin satu key yang dibagikan komunitas.
- Pemilik key dapat mengirim key miliknya agar tersedia untuk peserta lain.
- Situs menjelaskan proses dengan jujur: key baru memberi manfaat bila digunakan dan diterima di aplikasi Nusuk. Situs tidak dapat memastikan key masih aktif atau valid.

## Referensi

Referensi fungsional yang diberikan pengguna:

- https://keys-nusuk.labbaikai.com/

Gunakan referensi tersebut untuk memahami pola produk, bukan untuk menyalin desain, konten, kode, atau kumpulan key-nya. Referensi memperlihatkan direktori key, aksi salin, dan formulir kontribusi key. Produk baru harus mempunyai identitas visual serta aturan pemerataan sendiri.

## Konteks yang sudah diverifikasi

- Peserta Nusuk Challenge memperoleh satu key harian untuk membuka soal.
- Bila sebuah key digunakan dan diterima di aplikasi Nusuk, pemilik key dan pengguna key dapat memperoleh key tambahan.
- Pemenang disebut memperoleh kesempatan Umrah bersama satu pendamping. Detail hadiah lain harus selalu merujuk pada ketentuan resmi yang berlaku di aplikasi Nusuk.
- Kode dapat gagal karena sudah dipakai, duplikat, tidak lagi berlaku, atau alasan lain di pihak Nusuk. Jangan pernah menulis atau memberi kesan bahwa setiap key pasti berhasil.

## Batasan merek dan keamanan

Wajib tampil jelas di halaman utama dan dekat formulir:

> Situs komunitas ini tidak berafiliasi dengan Nusuk. Validasi key dilakukan oleh aplikasi Nusuk.

Jangan pernah meminta atau menyimpan:

- kata sandi Nusuk;
- OTP atau kode verifikasi;
- nomor paspor, identitas, atau data perjalanan;
- nomor kartu, pembayaran, maupun data sensitif lain.

Situs hanya membutuhkan key dan, bila diperlukan, nama tampilan opsional. Jangan membuat tombol atau alur yang menyerupai halaman login Nusuk.

## Kebutuhan produk versi pertama

### Halaman utama

1. Judul singkat yang menjelaskan fungsi situs, misalnya: “Saling berbagi key Nusuk Challenge.”
2. Penjelasan ringkas tentang cara kerja key dengan bahasa netral dan tanpa janji kemenangan.
3. Satu key yang ditampilkan untuk disalin, beserta tombol **Salin key**.
4. Umpan key lain agar pengguna dapat memilih key berbeda bila key pertama tidak diterima.
5. Formulir kontribusi key.
6. Pemberitahuan keamanan dan status “bukan situs resmi Nusuk”.
7. Tautan ke aplikasi atau kanal resmi Nusuk, bila URL resmi telah dikonfirmasi.

### Formulir kontribusi

Field minimal:

- `key` (wajib)
- `nama tampilan` (opsional, hanya untuk kredit kontributor)

Perilaku yang wajib ada:

- Validasi format key di klien dan server. Format yang pernah terlihat adalah `NG-` diikuti delapan karakter alfanumerik, tetapi jangan menjadikannya klaim resmi tanpa konfirmasi terbaru.
- Normalisasi key sebelum disimpan, misalnya trim spasi dan gunakan bentuk huruf yang konsisten.
- Cegah key duplikat secara atomik di basis data.
- Beri respons yang jujur: “Key berhasil dikirim untuk ditinjau” atau “Key ini sudah ada”, bukan “Key valid”.
- Sediakan batas pengiriman per IP atau mekanisme anti-spam yang setara.
- Jangan publikasikan alamat IP, email, atau metadata pengunjung.

### Penggunaan key

- Tombol salin harus benar-benar menyalin key ke clipboard dan memberi umpan balik yang jelas.
- Sediakan tombol “Key berikutnya” untuk menampilkan kandidat lain.
- Jangan membedakan key milik pemilik situs di urutan pertama secara permanen. Terapkan rotasi atau pengacakan yang adil.
- Jika key tidak diterima di Nusuk, beri pengguna jalan keluar yang jelas untuk mencoba key berikutnya, tanpa menyalahkan pengguna.
- Bila ingin menangkap laporan key bermasalah, gunakan aksi “Laporkan key” sederhana. Laporan tidak boleh otomatis mengungkap identitas pelapor.

## Model data minimum

Tabel `keys`:

- `id`
- `code_normalized` (unik)
- `display_name` (nullable)
- `status` (`pending`, `published`, `hidden`, `removed`)
- `created_at`
- `published_at`
- `report_count`

Tabel `key_reports`:

- `id`
- `key_id`
- `reason` (opsional, dibatasi panjangnya)
- `created_at`

Jangan simpan raw IP jika tidak diperlukan. Untuk pembatasan spam, lebih aman menyimpan token atau hash yang memiliki masa kedaluwarsa daripada menyimpan identitas permanen.

## Moderasi dan anti-penyalahgunaan

- Key baru sebaiknya masuk antrean `pending` sebelum tampil publik, setidaknya sampai mekanisme anti-spam terbukti memadai.
- Siapkan antarmuka admin yang dilindungi autentikasi untuk menyetujui, menyembunyikan, dan menghapus key.
- Batasi panjang input dan encode seluruh konten yang ditampilkan agar aman dari XSS.
- Terapkan rate limit pada kirim key, laporan, dan endpoint API publik.
- Jangan membuat endpoint yang mengungkap seluruh basis data key tanpa pembatasan pagination dan rate limit.
- Buat kebijakan retensi data singkat dan halaman privasi yang menjelaskan data apa yang diproses.

## Nada bahasa

- Hangat, sederhana, dan gotong royong.
- Tidak hard selling dan tidak menyatakan peluang menang meningkat secara pasti.
- Gunakan frasa seperti “membagikan key”, “mencoba key lain”, dan “bantu peserta lain”.
- Hindari: “pasti valid”, “jamin menang”, “resmi”, “terbaik”, “key tanpa batas”, atau klaim hadiah yang belum ditulis dalam ketentuan resmi.

Contoh pesan kosong:

> Belum ada key yang dapat ditampilkan. Kamu bisa menjadi orang pertama yang membagikannya.

Contoh pesan ketika key tidak diterima:

> Key ini mungkin sudah digunakan atau tidak lagi tersedia. Coba key berikutnya di aplikasi Nusuk.

## Keputusan yang masih perlu dikonfirmasi dengan pemilik

1. Nama dan domain situs.
2. Gaya visual atau aset merek, agar tidak menyerupai situs resmi Nusuk.
3. Stack dan layanan hosting/database yang diinginkan.
4. Apakah moderasi manual diwajibkan sebelum key muncul.
5. URL resmi Nusuk yang akan ditautkan.
6. Apakah situs memerlukan akun pengguna. Rekomendasi awal: tidak perlu akun untuk MVP, karena menambah risiko data dan friksi.

## Kriteria selesai MVP

- Pengunjung dapat menemukan, menyalin, dan mengganti key dengan antarmuka yang mudah di ponsel.
- Kontributor dapat mengirim key tanpa data sensitif.
- Duplikasi dan spam dasar tertangani di server.
- Ada moderasi, status key, serta kemampuan menyembunyikan key bermasalah.
- Semua klaim mengenai Nusuk dibatasi pada informasi yang terverifikasi dan diberi disclaimer non-afiliasi.
- Halaman memiliki state loading, kosong, sukses, dan galat.
- Seluruh tombol, formulir, navigasi, serta aksi salin diuji di desktop dan ponsel.

## Status proyek saat handoff

Belum ada implementasi website di repositori ini. Repositori saat ini berisi proyek video. Mulai dari penentuan stack dan struktur aplikasi baru, lalu bangun MVP sesuai dokumen ini.
