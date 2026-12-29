import type { QueryClient } from '@tanstack/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { Shell } from '~/components/Shell'
import { translator } from '~/lib/locale'
import { sessionQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import styles from '~/styles.css?url'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ context }) => ({ session: await context.queryClient.ensureQueryData(sessionQuery) }),
  loader: ({ context }) => context.session,
  head: ({ loaderData }) => {
    const { t } = translator(loaderData?.locale ?? 'en')
    const page = seo(loaderData, { title: t('meta.title'), description: t('meta.description') })
    return {
      meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#060a1c' },
        ...page.meta,
      ],
      links: [
        { rel: 'stylesheet', href: styles },
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' },
        { rel: 'apple-touch-icon', href: '/icon.png' },
      ],
    }
  },
  shellComponent: Document,
  component: Root,
})

function Root() {
  const { data } = useSuspenseQuery(sessionQuery)
  return (
    <I18nextProvider i18n={translator(data.locale)}>
      <Shell>
        <Outlet />
      </Shell>
    </I18nextProvider>
  )
}

function Document({ children }: { children: ReactNode }) {
  const session = Route.useLoaderData({ select: (data) => data?.locale })
  return (
    <html lang={session ?? 'en'}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
