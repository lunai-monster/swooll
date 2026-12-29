import { QueryClient } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'
import { travel } from '~/lib/transitions/travel'
import { Broken, Missing } from '~/routes/-shell/States'
import { routeTree } from '~/routeTree.gen'

export function getRouter() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    scrollRestoration: true,
    defaultViewTransition: true,
    defaultErrorComponent: Broken,
    defaultNotFoundComponent: Missing,
  })
  if (typeof document !== 'undefined')
    router.startViewTransition = (change) => {
      const still = router.shouldViewTransition === false
      router.shouldViewTransition = undefined
      return still ? change() : travel(change)
    }
  setupRouterSsrQueryIntegration({ router, queryClient })
  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
