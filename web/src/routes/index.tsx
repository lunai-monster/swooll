import { createFileRoute } from '@tanstack/react-router'
import { LineFeed } from '~/features/feed/line/LineFeed'
import { ListFeed } from '~/features/feed/list/ListFeed'
import { homeQuery } from '~/features/feed/queries'
import { StageFeed } from '~/features/feed/stage/StageFeed'
import { useSession } from '~/features/session/useSession'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'
import { Welcome } from './-welcome/Welcome'

export const Route = createFileRoute('/')({
  loader: async ({ context: { queryClient, session } }) => {
    if (!session.account) return
    await queryClient.infiniteQuery({ ...homeQuery(false), staleTime: 'static' })
  },
  head: ({ match }) => {
    const { session } = match.context
    const { t } = translator(session.locale)
    return seo(session, { title: t('meta.title'), description: t('meta.description'), path: '/' })
  },
  component: Home,
})

function Home() {
  const { account, feed } = useSession()
  if (!account) return <Welcome />
  if (feed === 'stage') return <StageFeed />
  return feed === 'line' ? <LineFeed account={account} /> : <ListFeed account={account} />
}
