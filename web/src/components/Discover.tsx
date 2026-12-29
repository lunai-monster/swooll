import { useQuery, useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useDeferredValue, useState } from 'react'
import { homeQuery, peopleQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import { Avatar } from './Avatar'
import { blend, Mosaic } from './Mosaic'
import { More } from './More'
import { Search } from './Search'

function People({ term }: { term: string }) {
  const { t } = useSession()
  const { data: people } = useQuery(peopleQuery(term))
  if (!people) return null
  if (people.length === 0) return <p className="text-xl">{t('search.none', { term })}</p>
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      {people.map((person) => (
        <li key={person.id}>
          <Link to="/@{$username}" params={{ username: person.username }} className="flex items-center gap-3 hover:text-glow">
            <Avatar person={person} className="size-14 text-xl" />
            <span className="min-w-0">
              <span className="block truncate text-lg font-semibold">{person.name}</span>
              <span className="block truncate text-sm text-mute">@{person.username}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function Discover() {
  const { t } = useSession()
  const home = useSuspenseInfiniteQuery(homeQuery(true))
  const { data } = home
  const tiles = blend(data.posts, data.live)
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  return (
    <div className="px-4 pt-24 pb-12 md:px-8 md:pt-24">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
        <h1 className="display text-headline">{t('nav.explore')}</h1>
        <Search label={t('search.people')} value={term} onChange={setTerm} />
      </div>
      <div className="mt-6">
        {wanted ? (
          <People term={wanted} />
        ) : tiles.length === 0 ? (
          <p className="text-2xl">{t('home.quiet')}</p>
        ) : (
          <>
            <Mosaic tiles={tiles} />
            <More query={home} />
          </>
        )}
      </div>
    </div>
  )
}
