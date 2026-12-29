import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { homeQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Account } from '~/lib/types'
import { useColumns } from '~/lib/useColumns'
import { Entry } from './Entry'
import { Fresh, Gyms, Live, Opening, Week } from './FeedParts'
import { More } from './More'

export function ListFeed({ account }: { account: Account }) {
  const { t } = useSession()
  const home = useSuspenseInfiniteQuery(homeQuery(false))
  const { posts, live, suggested } = home.data
  const { columns, settled } = useColumns(posts)
  return (
    <div data-feed="list" className="list grid w-full grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-7 px-4 pt-22 pb-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <h1 className="sr-only">{t('nav.start')}</h1>
      <Fresh posts={posts} />
      <aside className="grid min-w-0 content-start gap-7 lg:sticky lg:top-22 lg:order-last lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:[scrollbar-width:none]">
        <Week account={account} />
        <Live live={live} />
        <Gyms />
      </aside>
      <div className="grid min-w-0 content-start gap-4">
        <Opening account={account} suggested={suggested} empty={posts.length === 0} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:flex xl:items-start">
          {columns.map((column, index) => (
            <div key={index} className={settled ? 'grid min-w-0 flex-1 gap-4' : 'max-xl:contents xl:grid xl:min-w-0 xl:flex-1 xl:gap-4'}>
              {column.map(({ post, order }) => (
                <div key={post.id} style={settled ? undefined : { order }} className="min-w-0">
                  <Entry post={post} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <More query={home} />
      </div>
    </div>
  )
}
