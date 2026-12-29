import { createFileRoute } from '@tanstack/react-router'
import { floorQuery } from '~/features/floor/queries'
import { topicOf } from '~/features/floor/topics'
import { privateHead } from '~/features/session/head'
import { Floor, type Place } from './-floor/Floor'

export const Route = createFileRoute('/_member/floor')({
  validateSearch: ({ c, m, topic }: Record<string, unknown>): Place => {
    const known = topicOf(topic)
    return { ...(typeof c === 'string' && { c }), ...(typeof m === 'string' && { m }), ...(known && { topic: known }) }
  },
  loader: ({ context: { queryClient } }) => queryClient.query({ ...floorQuery, staleTime: 'static' }),
  head: privateHead('nav.floor'),
  component: Page,
})

function Page() {
  const place = Route.useSearch()
  const navigate = Route.useNavigate()
  return <Floor place={place} onPlace={(search, replace) => void navigate({ search, replace, viewTransition: false })} />
}
