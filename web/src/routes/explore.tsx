import { createFileRoute, redirect } from '@tanstack/react-router'
import { homeQuery } from '~/features/feed/queries'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'
import { Discover } from '~/routes/-explore/Discover'

export const Route = createFileRoute('/explore')({
  beforeLoad: ({ context: { session } }) => {
    if (!session.account) throw redirect({ to: '/login' })
  },
  loader: ({ context: { queryClient } }) => queryClient.ensureInfiniteQueryData(homeQuery(true)),
  head: ({ match: { context } }) => {
    const { t } = translator(context.session.locale)
    return seo(context.session, { title: `${t('nav.explore')} · Swooll`, description: t('meta.description'), hidden: true })
  },
  component: Discover,
})
