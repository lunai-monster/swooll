import { createFileRoute, redirect } from '@tanstack/react-router'
import { Timeline } from '~/components/Home'
import { translator } from '~/lib/locale'
import { homeQuery, profileQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'

export const Route = createFileRoute('/explore')({
  beforeLoad: ({ context: { session } }) => {
    if (!session.account) throw redirect({ to: '/login' })
  },
  loader: ({ context: { queryClient, session } }) =>
    Promise.all([
      queryClient.ensureQueryData(homeQuery(true)),
      queryClient.ensureQueryData(profileQuery(session.account!.username)),
    ]),
  head: ({ match: { context } }) => {
    const { t } = translator(context.session.locale)
    return seo(context.session, { title: `${t('nav.explore')} · Swooll`, description: t('meta.description'), hidden: true })
  },
  component: Explore,
})

function Explore() {
  const { account } = useSession()
  return account && <Timeline account={account} explore />
}
