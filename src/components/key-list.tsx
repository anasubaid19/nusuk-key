import { Copy01Icon, LinkSquare02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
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
import { nusukLink } from "../lib/key"
import type { useKeys } from "../lib/use-keys"
import { ManualCopy } from "./key-card"

type Props = { keys: ReturnType<typeof useKeys>; openEnabled: boolean }

export function KeyList({ keys, openEnabled }: Props) {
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
                  {/* Di layar sempit tombol turun ke baris sendiri, berdampingan. */}
                  <ItemActions className="w-full min-[480px]:w-auto">
                    {used ? (
                      <Button variant="outline" className="flex-1" disabled>
                        Sudah disalin
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="outline"
                          className="flex-1"
                          aria-label={`Salin ${key.code}`}
                          onClick={() => keys.copy(key)}
                        >
                          <HugeiconsIcon icon={Copy01Icon} aria-hidden="true" />
                          Salin
                        </Button>
                        {openEnabled && (
                          <Button asChild className="flex-1">
                            <a
                              href={nusukLink(key.code)}
                              target="_blank"
                              rel="noopener"
                              aria-label={`Buka di Nusuk ${key.code}`}
                              onClick={() => keys.open(key)}
                            >
                              <HugeiconsIcon icon={LinkSquare02Icon} aria-hidden="true" />
                              Buka di Nusuk
                            </a>
                          </Button>
                        )}
                      </>
                    )}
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
