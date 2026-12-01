export function SafetyNotes() {
  return (
    <section
      aria-labelledby="info-judul"
      className="grid gap-4 rounded-xl border bg-card p-5"
    >
      <h2 id="info-judul" className="text-2xl">
        Sebelum ikut
      </h2>
      <div>
        <h3 className="font-extrabold">Apa itu Nusuk Challenge?</h3>
        <p>
          Kuis pengetahuan Islam di aplikasi Nusuk, seputar Al-Qur'an, sirah Nabi, Makkah,
          dan Madinah. Hadiah yang diumumkan adalah umrah untuk pemenang dan satu
          pendamping.
        </p>
      </div>
      <div>
        <h3 className="font-extrabold">Apa itu key?</h3>
        <p>
          Peserta disebut mendapat satu key setiap hari, dan bisa mendapat tambahan lewat
          berbagi key.
        </p>
      </div>
      <p>
        Jawaban benar tidak berarti pasti menang; pemenang diundi. Cek ketentuan di
        aplikasi Nusuk.
      </p>
      <p className="rounded-lg border-2 border-destructive p-3">
        <strong>Waspada penipuan.</strong> Ikut tantangan ini tidak dipungut biaya. Jangan
        berikan kode OTP atau kata sandi kepada siapa pun.
      </p>
    </section>
  )
}
