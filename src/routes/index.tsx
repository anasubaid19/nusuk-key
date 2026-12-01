import { createFileRoute } from "@tanstack/react-router"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { HowTo } from "../components/how-to"
import { KeyCard } from "../components/key-card"
import { KeyList } from "../components/key-list"
import { SafetyNotes } from "../components/safety-notes"
import { ShareForm } from "../components/share-form"
import { DISCLAIMER, Intro, SiteHeader } from "../components/site-header"
import { useKeys } from "../lib/use-keys"
import { getPublicConfig } from "../server/public-config"

type Search = { tab?: "bagikan" }

export const Route = createFileRoute("/")({
  // Tab ada di alamat, supaya "/?tab=bagikan" bisa dikirim ke teman.
  validateSearch: (search): Search =>
    search.tab === "bagikan" ? { tab: "bagikan" } : {},
  loader: () => getPublicConfig(),
  component: Home,
})

const TAB =
  "h-12 text-base font-semibold text-foreground data-active:bg-ink data-active:text-cream data-active:hover:text-cream"

function Home() {
  const config = Route.useLoaderData()
  const { tab = "ambil" } = Route.useSearch()
  const navigate = Route.useNavigate()
  const keys = useKeys()

  function show(next: string) {
    navigate({
      search: next === "bagikan" ? { tab: "bagikan" } : {},
      replace: true,
      resetScroll: false,
    })
  }

  return (
    <>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-card focus:p-3 focus:font-bold focus:text-ink"
      >
        Lewati ke isi
      </a>
      <SiteHeader days={config.daysLeft} />
      <Intro />
      <main
        id="konten"
        tabIndex={-1}
        className="mx-auto grid max-w-5xl items-start gap-6 px-4 pb-10 min-[760px]:grid-cols-[1.3fr_1fr]"
      >
        <Tabs value={tab} onValueChange={show} className="min-w-0 gap-4">
          <TabsList className="w-full border bg-card p-1">
            <TabsTrigger value="ambil" className={TAB}>
              Ambil key
            </TabsTrigger>
            <TabsTrigger value="bagikan" className={TAB}>
              Bagikan key
            </TabsTrigger>
          </TabsList>
          <TabsContent value="ambil" className="grid gap-4 text-base">
            <section aria-label="Ambil key">
              <KeyCard
                keys={keys}
                openEnabled={config.nusukOpenEnabled}
                onShare={() => show("bagikan")}
              />
              <p role="status" className="mt-2 min-h-6 text-center text-sm font-semibold">
                {keys.notice}
              </p>
            </section>
            <KeyList keys={keys} openEnabled={config.nusukOpenEnabled} />
          </TabsContent>
          {/* Tetap terpasang supaya isian tidak hilang saat pindah tab. */}
          <TabsContent
            value="bagikan"
            forceMount
            className="text-base data-[state=inactive]:hidden"
          >
            <ShareForm
              days={config.daysLeft}
              siteOrigin={config.siteOrigin}
              onOwnKey={keys.addOwn}
            />
          </TabsContent>
        </Tabs>
        <aside className="grid min-w-0 gap-4">
          <HowTo />
          <SafetyNotes />
        </aside>
      </main>
      <footer className="border-t px-4 py-6 text-center text-xs text-muted-foreground">
        <p>{DISCLAIMER}</p>
        <a href="/privasi" className="inline-flex min-h-11 items-center underline">
          Privasi
        </a>
      </footer>
    </>
  )
}
