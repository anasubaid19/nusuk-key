import { createFileRoute } from "@tanstack/react-router"
import { HowTo } from "../components/how-to"
import { KeyCard } from "../components/key-card"
import { KeyList } from "../components/key-list"
import { SafetyNotes } from "../components/safety-notes"
import { ShareDock } from "../components/share-dock"
import { ShareForm } from "../components/share-form"
import { SiteHeader } from "../components/site-header"
import { useKeys } from "../lib/use-keys"
import { getPublicConfig } from "../server/public-config"

export const Route = createFileRoute("/")({
  loader: () => getPublicConfig(),
  component: Home,
})

function Home() {
  const config = Route.useLoaderData()
  const keys = useKeys()
  return (
    <>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-card focus:p-3 focus:font-bold"
      >
        Lewati ke isi
      </a>
      <SiteHeader days={config.daysLeft} />
      <main
        id="konten"
        tabIndex={-1}
        className="mx-auto -mt-20 grid max-w-5xl items-start gap-6 px-4 pb-10 min-[760px]:grid-cols-[1.2fr_1fr]"
      >
        <div className="grid min-w-0 gap-5">
          <section aria-label="Ambil key">
            <KeyCard keys={keys} openEnabled={config.nusukOpenEnabled} />
            <p role="status" className="mt-3 min-h-6 text-center text-sm font-semibold">
              {keys.notice}
            </p>
          </section>
          <KeyList keys={keys} />
        </div>
        <div className="grid min-w-0 gap-5">
          <HowTo />
          <ShareForm
            days={config.daysLeft}
            siteOrigin={config.siteOrigin}
            onOwnKey={keys.addOwn}
          />
          <SafetyNotes />
        </div>
      </main>
      <footer className="px-4 pb-28 text-center min-[760px]:pb-8">
        <a href="/privasi" className="inline-flex min-h-11 items-center underline">
          Privasi
        </a>
      </footer>
      <ShareDock />
    </>
  )
}
