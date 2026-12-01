import { createFileRoute } from "@tanstack/react-router"
import { KeyCard } from "../components/key-card"
import { KeyList } from "../components/key-list"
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
      <SiteHeader days={config.daysLeft} />
      <main className="mx-auto -mt-20 grid max-w-5xl items-start gap-6 px-4 pb-10 min-[760px]:grid-cols-[1.2fr_1fr]">
        <div className="grid min-w-0 gap-5">
          <section aria-label="Ambil key">
            <KeyCard keys={keys} openEnabled={config.nusukOpenEnabled} />
            <p role="status" className="mt-3 min-h-6 text-center text-sm font-semibold">
              {keys.notice}
            </p>
          </section>
          <KeyList keys={keys} />
        </div>
      </main>
    </>
  )
}
