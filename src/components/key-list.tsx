import { Button } from "@/components/ui/button"
import type { useKeys } from "../lib/use-keys"
import { ManualCopy } from "./key-card"

export function KeyList({ keys }: { keys: ReturnType<typeof useKeys> }) {
  if (keys.phase !== "ready" || keys.others.length === 0) return null
  return (
    <section aria-labelledby="lainnya" className="rounded-xl border bg-card p-5">
      <h2 id="lainnya" className="mb-2 text-2xl">
        Key lainnya
      </h2>
      <ul className="divide-y">
        {keys.others.map((key) => {
          const used = keys.usedIds.includes(key.id)
          return (
            <li key={key.id} className="py-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-lg font-extrabold break-all">{key.code}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {key.name ?? "Hamba Allah"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="h-11 shrink-0 border-2 border-deep bg-card px-5 font-bold text-deep"
                  aria-label={`${used ? "Salin lagi" : "Salin"} ${key.code}`}
                  onClick={() => keys.copy(key)}
                >
                  {used ? "Salin lagi" : "Salin"}
                </Button>
              </div>
              {keys.manualCode === key.code && <ManualCopy code={key.code} />}
            </li>
          )
        })}
      </ul>
      {keys.hasMore && (
        <Button
          variant="ghost"
          className="mt-2 h-11 w-full font-bold"
          onClick={keys.showMore}
        >
          Lihat lagi
        </Button>
      )}
    </section>
  )
}
