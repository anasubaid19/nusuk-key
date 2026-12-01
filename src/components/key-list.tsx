import { Fragment } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item"
import type { useKeys } from "../lib/use-keys"
import { ManualCopy } from "./key-card"

export function KeyList({ keys }: { keys: ReturnType<typeof useKeys> }) {
  if (keys.phase !== "ready" || keys.others.length === 0) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg leading-[1.3] font-bold">Key lainnya</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        <ItemGroup>
          {keys.others.map((key, index) => {
            const used = keys.usedIds.includes(key.id)
            const label = used ? "Sudah disalin" : "Salin"
            return (
              <Fragment key={key.id}>
                {index > 0 && <ItemSeparator />}
                <Item role="listitem" className="px-0">
                  <ItemContent className="min-w-0">
                    <ItemTitle translate="no" className="key-code text-base break-all">
                      {key.code}
                    </ItemTitle>
                    <ItemDescription>
                      <bdi>{key.name ?? "Hamba Allah"}</bdi>
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      variant="outline"
                      disabled={used}
                      aria-label={`${label} ${key.code}`}
                      onClick={() => keys.copy(key)}
                    >
                      {label}
                    </Button>
                  </ItemActions>
                  {keys.manualCode === key.code && <ManualCopy code={key.code} />}
                </Item>
              </Fragment>
            )
          })}
        </ItemGroup>
        {keys.hasMore && (
          <Button variant="secondary" onClick={keys.showMore}>
            Lihat lagi
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
