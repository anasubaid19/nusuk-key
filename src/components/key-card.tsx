import {
  AlertCircleIcon,
  Copy01Icon,
  Flag01Icon,
  Key01Icon,
  LinkSquare02Icon,
  RefreshIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { nusukLink } from "../lib/key"
import type { useKeys } from "../lib/use-keys"

type Keys = ReturnType<typeof useKeys>

const EMPTY_COPY = {
  none: [
    "Belum ada key",
    "Belum ada key yang dapat ditampilkan. Kamu bisa menjadi orang pertama yang membagikannya.",
  ],
  own: [
    "Baru ada key milikmu",
    "Key peserta lain akan muncul di sini setelah mereka berbagi.",
  ],
  used: [
    "Tidak ada key lain",
    "Semua key di sini sudah kamu pakai atau lewati. Key baru akan muncul setelah peserta lain berbagi.",
  ],
} as const

function State(props: {
  icon: IconSvgElement
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <Empty className="min-h-72">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={props.icon} aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>{props.title}</EmptyTitle>
          <EmptyDescription>{props.description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{props.children}</EmptyContent>
      </Empty>
    </Card>
  )
}

function Loading() {
  return (
    <Card aria-busy="true">
      <CardHeader>
        <CardTitle>Mengambil key…</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Skeleton className="h-20" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </CardContent>
    </Card>
  )
}

type Props = { keys: Keys; openEnabled: boolean; onShare: () => void }

export function KeyCard({ keys, openEnabled, onShare }: Props) {
  const { phase, current, emptyReason, manualCode } = keys

  if (phase === "loading") return <Loading />
  if (phase === "error") {
    return (
      <State
        icon={AlertCircleIcon}
        title="Gagal memuat"
        description="Daftar key gagal dimuat. Periksa koneksimu."
      >
        <Button size="lg" onClick={keys.retry}>
          Coba lagi
        </Button>
      </State>
    )
  }
  if (!current) {
    const [title, description] = EMPTY_COPY[emptyReason]
    return (
      <State icon={Key01Icon} title={title} description={description}>
        {emptyReason === "used" ? (
          <Button size="lg" onClick={keys.retry}>
            Cek key baru
          </Button>
        ) : (
          <Button size="lg" onClick={onShare}>
            Bagikan key kamu
          </Button>
        )}
      </State>
    )
  }

  const used = keys.usedIds.includes(current.id)
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg leading-[1.3] font-bold">Key untukmu</h2>
        </CardTitle>
        <CardDescription>
          Dibagikan oleh <bdi>{current.name ?? "Hamba Allah"}</bdi>.{" "}
          {openEnabled
            ? "Tekan Buka di Nusuk, atau salin lalu tempel."
            : "Salin lalu tempel."}
        </CardDescription>
        {used && (
          <CardAction>
            <Badge variant="secondary">Sudah kamu pakai</Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="grid gap-3">
        <p
          translate="no"
          className="rounded-lg border bg-muted px-3 py-5 key-code text-center text-[clamp(1.5rem,7vw,2.25rem)] leading-[1.2] font-bold break-all"
        >
          {current.code}
        </p>
        {used ? (
          <>
            <Button size="lg" variant="outline" disabled>
              <HugeiconsIcon icon={Tick02Icon} aria-hidden="true" />
              Sudah disalin
            </Button>
            <Button size="lg" onClick={() => keys.next(current)}>
              Ambil key berikutnya
            </Button>
          </>
        ) : (
          <>
            {openEnabled && (
              <Button asChild size="lg">
                <a
                  href={nusukLink(current.code)}
                  target="_blank"
                  rel="noopener"
                  onClick={() => keys.open(current)}
                >
                  <HugeiconsIcon icon={LinkSquare02Icon} aria-hidden="true" />
                  Buka di Nusuk
                </a>
              </Button>
            )}
            <Button
              size="lg"
              variant={openEnabled ? "outline" : "default"}
              onClick={() => keys.copy(current)}
            >
              <HugeiconsIcon icon={Copy01Icon} aria-hidden="true" />
              Salin key
            </Button>
          </>
        )}
        {manualCode === current.code && <ManualCopy code={manualCode} />}
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-2">
        <Button
          variant="ghost"
          className="h-auto min-h-11 shrink whitespace-normal"
          onClick={() => keys.skip(current)}
        >
          <HugeiconsIcon icon={RefreshIcon} aria-hidden="true" />
          Tidak diterima? Coba key lain
        </Button>
        <Button
          variant="ghost"
          className="text-muted-foreground"
          onClick={() => keys.report(current)}
        >
          <HugeiconsIcon icon={Flag01Icon} aria-hidden="true" />
          Laporkan key
        </Button>
      </CardFooter>
    </Card>
  )
}

export function ManualCopy({ code }: { code: string }) {
  return (
    <Input
      readOnly
      value={code}
      aria-label="Salin kode ini secara manual"
      className="key-code text-center"
      ref={(node) => node?.select()}
    />
  )
}
