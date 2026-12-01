import { createRouter as createTanStackRouter } from "@tanstack/react-router"
import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start"
import { routeTree } from "./routeTree.gen"

const getNonce = createIsomorphicFn()
  .server(() => (getGlobalStartContext() as { nonce?: string } | undefined)?.nonce)
  .client(
    () => document.querySelector<HTMLMetaElement>("meta[property='csp-nonce']")?.content,
  )

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    ssr: { nonce: getNonce() },

    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  })

  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
