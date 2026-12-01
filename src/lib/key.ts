const KEY_PATTERN = /NG[-‐-―−﹣－]([A-Za-z0-9]{8})(?![A-Za-z0-9])/i
const INVISIBLE = /[\p{Cc}\p{Cf}]/gu
const INVISIBLE_FORMAT = /\p{Cf}/gu
const LINK = /(https?:\/\/|www\.|\b[\w-]+\.(com|id|net|org|me|ly|xyz|co)\b)/i
const PHONE = /\d(?:[\s.-]?\d){5,}/
const NAME_MAX = 30

// Tiap %XX berurutan didekode sendiri, supaya satu "%" nyasar tidak menggagalkan semuanya.
function decode(input: string): string {
  return input.replace(/(%[0-9a-f]{2})+/gi, (run) => {
    try {
      return decodeURIComponent(run)
    } catch {
      return run
    }
  })
}

/** Ambil key pertama dari teks bebas. Huruf besar/kecil 8 karakter tidak diubah. */
export function extractKey(input: string): string | null {
  // Soft hyphen adalah tanda hubung tak terlihat; tanda arah dan lebar-nol dibuang.
  const text = decode(input).replace(/­/g, "-").replace(INVISIBLE_FORMAT, "")
  const match = text.match(KEY_PATTERN)
  return match ? `NG-${match[1]}` : null
}

export function cleanName(
  input: string | undefined,
): { ok: true; name: string | null } | { ok: false } {
  const name = (input ?? "").replace(INVISIBLE, "").replace(/\s+/g, " ").trim()
  if (!name) return { ok: true, name: null }
  if ([...name].length > NAME_MAX || LINK.test(name) || PHONE.test(name)) {
    return { ok: false }
  }
  return { ok: true, name }
}

export function nusukLink(code: string): string {
  return `https://services.nusuk.sa/app?p=27&id=${encodeURIComponent(code)}`
}

export function whatsappLink(code: string, siteOrigin: string): string {
  const text = `Bismillah, ini key Nusuk Challenge saya: ${code}\nKey lain dari sesama peserta ada di ${siteOrigin}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
