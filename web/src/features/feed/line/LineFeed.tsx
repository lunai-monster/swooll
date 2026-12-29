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
import { Me } from './Me'

const RAIL = 'min-w-0 flex-col gap-6 lg:sticky lg:top-22 lg:h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:[scrollbar-width:none]'

export function LineFeed({ account }: { account: Account }) {
  const { t } = useSession()
  const home = useSuspenseInfiniteQuery(homeQuery(false))
  const { posts, live, suggested } = home.data
  return (
    <div data-feed="line" className="list grid w-full grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-8 px-4 pt-22 pb-16 md:px-8 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_minmax(0,43rem)_minmax(0,1fr)] min-[1720px]:gap-x-16 min-[1720px]:grid-cols-[minmax(0,1fr)_minmax(0,50rem)_minmax(0,1fr)]">
      <h1 className="sr-only">{t('nav.start')}</h1>
      <Fresh posts={posts} />
      <aside className={`${RAIL} hidden xl:flex`}>
        <Me account={account} />
        <Week account={account} />
      </aside>
      <aside className={`${RAIL} flex lg:order-last`}>
        <Live live={live} variant="tower" />
      </aside>
      <div className="grid min-w-0 content-start gap-6 md:gap-12">
        <Opening layout="stack" account={account} suggested={suggested} empty={posts.length === 0} />
        {posts.map((post) => (
          <FeedEntry key={post.id} post={post} density="roomy" />
        ))}
        <More query={home} />
      </div>
    </div>
  )
}
