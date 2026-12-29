import { useQuery, useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { number } from '~/lib/format'
import { homeQuery, profileQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Account } from '~/lib/types'
import { Avatar } from './Avatar'
import { Dither } from './Dither'
import { Entry } from './Entry'
import { Fresh, Live, Opening, Week } from './FeedParts'
import { More } from './More'
import { Figure } from './Workout'

const RAIL = 'min-w-0 flex-col gap-6 lg:sticky lg:top-22 lg:h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:[scrollbar-width:none]'

function Me({ account }: { account: Account }) {
  const { t, locale } = useSession()
  const { data } = useQuery(profileQuery(account.username))
  return (
    <Link to="/@{$username}" params={{ username: account.username }} className="tone-volt relative isolate flex min-h-80 flex-1 flex-col overflow-hidden rounded-3xl p-7">
      <Dither kind="ridge" seed={account.id} level={0.75} clear="top bottom" bright moving className="absolute inset-0 -z-10" />
      <Avatar person={account} className="size-20 text-3xl" />
      <span className="title mt-auto block truncate pb-[0.1em] text-4xl">{account.name}</span>
      <span className="block truncate opacity-80">@{account.username}</span>
      <span className="mt-5 flex min-h-13 gap-8">
        {data && (
          <>
            <Figure
              value={number(data.profile.followers_count, locale)}
              label={t('profile.followers', { count: data.profile.followers_count })}
            />
            <Figure value={number(data.profile.following_count, locale)} label={t('profile.followingCount')} />
          </>
        )}
      </span>
    </Link>
  )
}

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
        <Live live={live} tall />
      </aside>
      <div className="grid min-w-0 content-start gap-6 md:gap-12">
        <Opening narrow account={account} suggested={suggested} empty={posts.length === 0} />
        {posts.map((post) => (
          <Entry key={post.id} post={post} tall />
        ))}
        <More query={home} />
      </div>
    </div>
  )
}
