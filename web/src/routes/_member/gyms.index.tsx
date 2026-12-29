import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useDeferredValue, useState } from 'react'
import { Search } from '~/components/Search'
import { byActivity } from '~/features/gyms/gyms'
import { GymTile } from '~/features/gyms/GymTile'
import { gymsQuery } from '~/features/gyms/queries'
import { privateHead } from '~/features/session/head'
import { useSession } from '~/features/session/useSession'

export const Route = createFileRoute('/_member/gyms/')({
  loader: ({ context: { queryClient } }) => queryClient.query({ ...gymsQuery(''), staleTime: 'static' }),
  head: privateHead('nav.gyms'),
  component: Gyms,
})

const LEAD = ['lg:col-span-1', 'lg:col-span-3', 'lg:col-span-2']

function Gyms() {
  const { t } = useSession()
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  const { data: all } = useSuspenseQuery(gymsQuery(''))
  const { data: gyms = all } = useQuery(gymsQuery(wanted))
  const busy = byActivity(gyms)
  return (
    <div className="px-4 pt-24 pb-12 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
        <h1 className="display text-headline">{t('nav.gyms')}</h1>
        <Search label={t('gyms.search')} value={term} onChange={setTerm} />
      </div>
      {gyms.length === 0 && <p className="mt-8 text-2xl">{t('gyms.none')}</p>}
      <ul className="mt-6 grid auto-rows-[minmax(16rem,calc((100dvh-14rem)/2))] gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {busy.map((gym, index) => (
          <li key={gym.id} className={index === 0 ? `${busy.length % 2 ? 'sm:col-span-2' : ''} ${LEAD[busy.length % 3]}` : ''}>
            <GymTile gym={gym} wide={index === 0 && busy.length % 3 !== 0} />
          </li>
        ))}
      </ul>
    </div>
  )
}
