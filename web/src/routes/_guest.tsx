import { createFileRoute, redirect } from '@tanstack/react-router'
import { innerPath } from '~/lib/innerPath'

export const Route = createFileRoute('/_guest')({
  validateSearch: (search: { redirect?: unknown }): { redirect?: string } => ({ redirect: innerPath(search.redirect) }),
  beforeLoad: ({ context: { session }, search }) => {
    if (!session.account) return
    if (search.redirect) throw redirect({ href: search.redirect })
    throw redirect({ to: '/@{$username}', params: { username: session.account.username } })
  },
})
