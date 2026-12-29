import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_member')({
  beforeLoad: ({ context: { session }, location }) => {
    if (!session.account) throw redirect({ to: '/login', search: { redirect: location.href } })
  },
})
