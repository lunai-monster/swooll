import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { More } from '~/components/LoadMore'
import { Fresh } from '~/features/feed/Fresh'
import { Opening } from '~/features/feed/Opening'
import { Live } from '~/features/feed/panels/Live'
import { Week } from '~/features/feed/panels/Week'
import { homeQuery } from '~/features/feed/queries'
import { FeedEntry } from '~/features/posts/entry/FeedEntry'
import type { Account } from '~/features/session/types'
import { useSession } from '~/features/session/useSession'
import { Gyms } from './Gyms'
import { useColumns } from './useColumns'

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
        <Live live={live} variant="strip" />
        <Gyms />
      </aside>
      <div className="grid min-w-0 content-start gap-4">
        <Opening layout="row" account={account} suggested={suggested} empty={posts.length === 0} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:flex xl:items-start">
          {columns.map((column, index) => (
            <div key={index} className={settled ? 'grid min-w-0 flex-1 gap-4' : 'max-xl:contents xl:grid xl:min-w-0 xl:flex-1 xl:gap-4'}>
              {column.map(({ post, order }) => (
                <div key={post.id} style={settled ? undefined : { order }} className="min-w-0">
                  <FeedEntry post={post} />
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
