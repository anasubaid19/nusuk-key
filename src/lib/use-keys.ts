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
  const skipped = useRef(new Set<number>())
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
        ...getStore().used(),
        ...getStore().mine(),
        ...skipped.current,
        ...kept.map((key) => key.id),
      ]
      const result = await fetchNext(exclude, BATCH)
      if (!result.ok) {
        setNotice(result.error)
        if (kept.length === 0) setPhase("error")
        return
      }
      setTotal(result.data.totalPublished)
      // Digabung ke antrean terbaru: pengguna bisa sudah melewati key selagi menunggu.
      setQueue((now) =>
        mergeQueue(now, result.data.keys, {
          gone: new Set([...skipped.current, ...getStore().mine()]),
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
    skipped.current.add(id)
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

  function showAgain() {
    getStore().resetUsed()
    skipped.current.clear()
    setUsedIds([])
    setNotice("")
    setQueue([])
    load([])
  }

  function addOwn(id: number) {
    getStore().markMine(id)
    const rest = queue.filter((key) => key.id !== id)
    setQueue((now) => now.filter((key) => key.id !== id))
    if (rest.length === 0) load([])
  }

  const current = queue[0]
  const hasHistory = (store.current?.used().length ?? 0) > 0 || skipped.current.size > 0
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
    open: (key: PublicKey) => markUsed(key.id),
    copy,
    skip: (key: PublicKey) =>
      drop(
        key.id,
        "Key ini mungkin sudah digunakan atau tidak lagi tersedia. Coba key berikutnya di aplikasi Nusuk.",
      ),
    report,
    showMore,
    showAgain,
  }
}
