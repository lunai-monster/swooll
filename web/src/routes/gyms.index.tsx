import { useSuspenseQuery, useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useDeferredValue, useState } from 'react'
import { Dither } from '~/components/Dither'
import { Search } from '~/components/Search'
import { privateHead, requireAccount } from '~/lib/guard'
import { gymsQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'

export const Route = createFileRoute('/gyms/')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(gymsQuery('')),
  head: privateHead('nav.gyms'),
  component: Gyms,
})

function Gyms() {
  const { t } = useSession()
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  const { data: all } = useSuspenseQuery(gymsQuery(''))
  const { data: gyms = all } = useQuery(gymsQuery(wanted))
  return (
    <div className="px-4 pt-24 pb-12 md:px-8 md:pt-28">
      <h1 className="display mb-8 text-[clamp(3.500rem,11vw,10rem)]">{t('nav.gyms')}</h1>
      <Search label={t('gyms.search')} value={term} onChange={setTerm} />
      {gyms.length === 0 && <p className="mt-8 text-2xl">{t('gyms.none')}</p>}
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {gyms.map((gym) => (
          <li key={gym.id}>
            <Link
              to="/gyms/$id"
              params={{ id: gym.id }}
              className="relative isolate flex min-h-72 flex-col justify-between overflow-hidden rounded-card border border-line p-5 hover:border-glow"
            >
              <Dither
                kind="ripple"
                seed={gym.id}
                level={gym.active_count / 8}
                at={[0.78, 0.68]}
                clear="left"
                moving={gym.active_count > 0}
                name={`gym-${gym.id}`}
                className="absolute inset-0 -z-10"
              />
              <span>
                <span className="block max-w-[16ch] text-3xl/tight font-medium tracking-tight">{gym.name}</span>
                <span className="mt-1 block">{[gym.city, gym.region].filter(Boolean).join(', ')}</span>
              </span>
              <span>
                <span className="led block text-7xl">{gym.active_count}</span>
                <span className="mt-1 block text-sm">{t('gyms.here', { count: gym.active_count })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
