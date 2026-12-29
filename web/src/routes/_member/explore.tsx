import { createFileRoute } from '@tanstack/react-router'
import { homeQuery } from '~/features/feed/queries'
import { privateHead } from '~/features/session/head'
import { Discover } from './-explore/Discover'

export const Route = createFileRoute('/_member/explore')({
  loader: ({ context: { queryClient } }) => queryClient.infiniteQuery({ ...homeQuery(true), staleTime: 'static' }),
  head: privateHead('nav.explore'),
  component: Discover,
})
