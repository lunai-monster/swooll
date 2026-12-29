import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { number, weight } from '~/lib/format'
import { homeQuery, profileQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Account, Workout } from '~/lib/types'
import { pick } from '~/lib/weight'
import { Avatar } from './Avatar'
import { PostCard, PostTile } from './Post'
import { Figure } from './Workout'

function Stories({ live }: { live: Workout[] }) {
  const { t, unit, locale } = useSession()
  return (
    <section className="border-b border-line py-4 max-md:px-3">
      <h2 className="text-sm font-bold">{t('home.live')}</h2>
      {live.length === 0 ? (
        <p className="mt-1 text-sm text-mute">{t('home.nobody')}</p>
      ) : (
        <ul className="mt-3 flex gap-4 overflow-x-auto p-1">
          {live.map((workout) => {
            const last = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
            return (
              <li key={workout.id} className="shrink-0">
                <Link to="/w/$id" params={{ id: workout.id }} className="grid w-22 justify-items-center gap-1 text-center text-sm">
                  <span className="story mb-1 rounded-full p-1">
                    <Avatar person={workout.user} className="size-17 border-3 border-page text-2xl" />
                  </span>
                  <span className="w-full truncate">{workout.user.name}</span>
                  <span className="w-full truncate font-bold text-glow">
                    {last
                      ? `${weight(pick(last, unit), unit, locale)} × ${last.reps}`
                      : (workout.title ?? t('workout.untitled'))}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function Me({ account }: { account: Account }) {
  const { t, unit, locale } = useSession()
  const { data } = useSuspenseQuery(profileQuery(account.username))
  const records = [...data.records].sort((a, b) => b.weight_kg - a.weight_kg).slice(0, 5)
  return (
    <aside className="sticky top-0 self-start pt-8 max-lg:hidden">
      <Link to="/@{$username}" params={{ username: account.username }} className="flex items-center gap-3">
        <Avatar person={account} className="size-12 text-lg" />
        <span className="min-w-0">
          <span className="block truncate font-bold">{account.username}</span>
          <span className="block truncate text-sm text-mute">{account.name}</span>
        </span>
      </Link>
      <div className="mt-6 flex gap-10">
        <Figure
          value={number(data.profile.followers_count, locale)}
          label={t('profile.followers', { count: data.profile.followers_count })}
        />
        <Figure value={number(data.profile.following_count, locale)} label={t('profile.followingCount')} />
      </div>
      {records.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-bold text-mute">{t('profile.records')}</h2>
          <ul className="mt-2">
            {records.map((record) => (
              <li key={record.id} className="flex items-baseline justify-between gap-3 py-1.5">
                <span className="min-w-0 truncate">{record.exercise.name}</span>
                <span className="font-bold whitespace-nowrap text-glow">{weight(pick(record, unit), unit, locale)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  )
}

export function Timeline({ account }: { account: Account }) {
  const { t } = useSession()
  const { data } = useSuspenseQuery(homeQuery(false))
  return (
    <div className="mx-auto grid w-full max-w-[30rem] lg:max-w-[54rem] lg:grid-cols-[30rem_1fr] lg:gap-16">
      <div className="min-w-0 md:pt-4">
        <h1 className="sr-only">{t('nav.start')}</h1>
        <Stories live={data.live} />
        {data.posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
        {data.posts.length === 0 && (
          <section className="grid justify-items-start gap-4 px-3 py-10 md:px-0">
            <p className="max-w-[48ch] text-lg">{t('home.empty')}</p>
            <Link to="/explore" className="btn btn-main">
              {t('nav.explore')}
            </Link>
          </section>
        )}
      </div>
      <Me account={account} />
    </div>
  )
}

export function Discover() {
  const { t } = useSession()
  const { data } = useSuspenseQuery(homeQuery(true))
  return (
    <div className="mx-auto w-full max-w-[60rem] md:px-5 md:pt-8">
      <h1 className="sr-only">{t('nav.explore')}</h1>
      {data.posts.length === 0 && <p className="px-3 py-10 text-lg">{t('home.quiet')}</p>}
      <ul className="grid grid-cols-3 gap-0.5 md:gap-1">
        {data.posts.map((post, index) => (
          <li key={post.id} className={index % 10 === 2 ? 'col-span-2 row-span-2' : ''}>
            <PostTile post={post} />
          </li>
        ))}
      </ul>
    </div>
  )
}
