import { useCallback, useEffect, useRef, useState } from "react"
import type { PublicKey } from "../server/keys"
import { fetchNext, postReport, postUse } from "./api-client"
import { copyText } from "./clipboard"
import { emptyReason, mergeQueue } from "./queue"
import { browserStorage, createUsedStore, type UsedStore } from "./used-store"

const BATCH = 20
const PAGE = 5

export type Phase = "loading" | "ready" | "error"

export function useKeys() {
  const store = useRef<UsedStore | null>(null)
  const [queue, setQueue] = useState<PublicKey[]>([])
  const [phase, setPhase] = useState<Phase>("loading")
  const [total, setTotal] = useState(0)
  const [visible, setVisible] = useState(PAGE)
  const [usedIds, setUsedIds] = useState<number[]>([])
  const [notice, setNotice] = useState("")
  const [manualCode, setManualCode] = useState("")

  const getStore = useCallback(() => {
    store.current ??= createUsedStore(browserStorage())
    return store.current
  }, [])

  const load = useCallback(
    async (kept: PublicKey[]) => {
      if (kept.length === 0) setPhase("loading")
      const exclude = [
        ...getStore().skipped(),
        ...getStore().used(),
        ...getStore().mine(),
        ...kept.map((key) => key.id),
      ]
      // Hanya saat antrean kosong: minta key utama yang terakhir dilihat.
      const pin = kept.length === 0 ? getStore().pinned() : null
      const result = await fetchNext(exclude, BATCH, pin)
      if (!result.ok) {
        setNotice(result.error)
        if (kept.length === 0) setPhase("error")
        return
      }
      setTotal(result.data.totalPublished)
      // Digabung ke antrean terbaru: pengguna bisa sudah melewati key selagi menunggu.
      setQueue((now) =>
        mergeQueue(now, result.data.keys, {
          gone: new Set([...getStore().skipped(), ...getStore().mine()]),
          used: new Set(getStore().used()),
        }),
      )
      setPhase("ready")
    },
    [getStore],
  )

  useEffect(() => {
    load([])
  }, [load])

  const currentId = queue[0]?.id
  useEffect(() => {
    if (currentId !== undefined) getStore().pin(currentId)
  }, [currentId, getStore])

  function markUsed(id: number) {
    getStore().markUsed(id)
    setUsedIds((ids) => [...ids, id])
    postUse(id)
  }

  async function copy(key: PublicKey) {
    const ok = await copyText(key.code)
    setManualCode(ok ? "" : key.code)
    setNotice(ok ? `${key.code} tersalin` : "Salin manual kode di bawah ini.")
    if (ok) markUsed(key.id)
  }

  function drop(id: number, message: string) {
    getStore().markSkipped(id)
    const rest = queue.filter((key) => key.id !== id)
    setQueue((now) => now.filter((key) => key.id !== id))
    setManualCode("")
    setNotice(message)
    if (rest.length <= visible) load(rest)
  }

  async function report(key: PublicKey) {
    const result = await postReport(key.id)
    if (!result.ok) return setNotice(result.error)
    drop(key.id, "Terima kasih, laporan dicatat.")
  }

  function showMore() {
    setVisible((count) => count + PAGE)
    if (queue.length <= visible + PAGE) load(queue)
  }

  function addOwn(id: number) {
    getStore().markMine(id)
    const rest = queue.filter((key) => key.id !== id)
    setQueue((now) => now.filter((key) => key.id !== id))
    if (rest.length === 0) load([])
  }

  const current = queue[0]
  const hasHistory =
    (store.current?.used().length ?? 0) > 0 || (store.current?.skipped().length ?? 0) > 0
  return {
    phase,
    emptyReason: emptyReason(total, hasHistory),
    addOwn,
    current,
    others: queue.slice(1, 1 + visible),
    hasMore: queue.length > 1 + visible,
    usedIds,
    notice,
    manualCode,
    retry: () => load([]),
    // Ditunda sebentar: tombol diganti setelah dipakai, tautannya harus sempat terbuka.
    open: (key: PublicKey) => setTimeout(() => markUsed(key.id), 100),
    next: (key: PublicKey) => drop(key.id, ""),
    copy,
    skip: (key: PublicKey) =>
      drop(
        key.id,
        "Key ini mungkin sudah digunakan atau tidak lagi tersedia. Coba key berikutnya di aplikasi Nusuk.",
      ),
    report,
    showMore,
  }
}
