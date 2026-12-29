import { createFileRoute } from '@tanstack/react-router'
import { floorQuery } from '~/features/floor/queries'
import { privateHead } from '~/features/session/head'
import { Floor } from './-floor/Floor'

export const Route = createFileRoute('/_member/floor')({
  validateSearch: ({ c }: Record<string, unknown>): { c?: string } => (typeof c === 'string' ? { c } : {}),
  loader: ({ context: { queryClient } }) => queryClient.query({ ...floorQuery, staleTime: 'static' }),
  head: privateHead('nav.floor'),
  component: Page,
})

function Page() {
  const { c } = Route.useSearch()
  const navigate = Route.useNavigate()
  return <Floor chosen={c ?? null} onChoose={(id) => void navigate({ search: id ? { c: id } : {}, viewTransition: false })} />
}
