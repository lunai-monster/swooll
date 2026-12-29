import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import { More } from '~/components/LoadMore'
import { Search } from '~/components/Search'
import { homeQuery } from '~/features/feed/queries'
import { blend } from '~/features/posts/blend'
import { Mosaic } from '~/features/posts/Mosaic'
import { useSession } from '~/features/session/useSession'
import { People } from './People'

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
