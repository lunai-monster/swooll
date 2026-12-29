import { useQuery, useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useDeferredValue, useState } from 'react'
import { homeQuery, peopleQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import { Avatar } from './Avatar'
import { More } from './More'
import { PostTile } from './Post'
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
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  return (
    <div className="px-4 pt-24 pb-12 md:px-8 md:pt-28">
      <h1 className="display mb-8 text-[clamp(3.500rem,11vw,10rem)]">{t('nav.explore')}</h1>
      <Search label={t('search.people')} value={term} onChange={setTerm} />
      <div className="mt-6">
        {wanted ? (
          <People term={wanted} />
        ) : data.posts.length === 0 ? (
          <p className="text-2xl">{t('home.quiet')}</p>
        ) : (
          <>
            <ul className="grid grid-flow-dense grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
              {data.posts.map((post, index) => (
                <li key={post.id} className={index % 7 === 0 ? 'col-span-2 row-span-2' : ''}>
                  <PostTile post={post} />
                </li>
              ))}
            </ul>
            <More query={home} />
          </>
        )}
      </div>
    </div>
  )
}
