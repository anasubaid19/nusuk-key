const USED = "nk-used"
const MINE = "nk-mine"
const MAX_IDS = 5000

export type UsedStore = ReturnType<typeof createUsedStore>

function read(storage: Storage | null, key: string): number[] {
  try {
    const value: unknown = JSON.parse(storage?.getItem(key) ?? "[]")
    return Array.isArray(value) ? value.filter(Number.isSafeInteger) : []
  } catch {
    return []
  }
}

/** Riwayat di browser. Bila penyimpanan diblokir, tetap jalan di memori. */
export function createUsedStore(storage: Storage | null) {
  let used = read(storage, USED)
  let mine = read(storage, MINE)

  // Instans lain (tab lain) bisa menulis lebih dulu: gabungkan sebelum menulis.
  function refresh() {
    used = [...new Set([...read(storage, USED), ...used])]
    mine = [...new Set([...read(storage, MINE), ...mine])]
  }

  function save() {
    mine = mine.slice(-MAX_IDS)
    used = used.slice(Math.max(used.length - (MAX_IDS - mine.length), 0))
    try {
      storage?.setItem(USED, JSON.stringify(used))
      storage?.setItem(MINE, JSON.stringify(mine))
    } catch {
      // Penyimpanan penuh atau diblokir: riwayat hanya bertahan selama halaman dibuka.
    }
  }

  function add(list: number[], id: number): number[] {
    return list.includes(id) ? list : [...list, id]
  }

  return {
    used: () => used,
    mine: () => mine,
    markUsed(id: number) {
      refresh()
      used = add(used, id)
      save()
    },
    markMine(id: number) {
      refresh()
      mine = add(mine, id)
      save()
    },
    resetUsed() {
      refresh()
      used = []
      save()
    },
  }
}

export function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
