import { createFileRoute } from '@tanstack/react-router'
import { homeQuery } from '~/features/feed/queries'
import { privateHead, requireAccount } from '~/features/session/guards'
import { Discover } from './-explore/Discover'

export const Route = createFileRoute('/explore')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient } }) => queryClient.infiniteQuery({ ...homeQuery(true), staleTime: 'static' }),
  head: privateHead('nav.explore'),
  component: Discover,
})
