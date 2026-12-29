import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { number, weight } from '~/lib/format'
import { homeQuery, profileQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Account, Workout } from '~/lib/types'
import { pick } from '~/lib/weight'
import { Avatar } from './Avatar'
import { PostCard } from './Post'
import { Figure } from './Workout'

function LiveStrip({ live }: { live: Workout[] }) {
  const { t, unit, locale } = useSession()
  return (
    <section className="glass p-5 sm:p-6">
      <h2 className="text-xl font-semibold tracking-tight">{t('home.live')}</h2>
      {live.length === 0 ? (
        <p className="mt-1 text-white/85">{t('home.nobody')}</p>
      ) : (
        <ul className="-mx-5 mt-4 flex gap-3 overflow-x-auto px-5 pb-1 sm:-mx-6 sm:px-6">
          {live.map((workout) => {
            const last = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
            return (
              <li key={workout.id} className="shrink-0">
                <Link
                  to="/w/$id"
                  params={{ id: workout.id }}
                  className="card flex min-w-60 flex-col gap-5 p-4 transition-shadow hover:shadow-[0_0_0_3px_var(--color-mint)]"
                >
                  <span className="flex items-center gap-2.5 font-semibold">
                    <Avatar person={workout.user} className="size-9 rounded-lg text-sm" />
                    {workout.user.name}
                    <i className="beat ml-auto size-2.5 rounded-full bg-mint" />
                  </span>
                  <span className="display text-3xl">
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
    <aside className="grid gap-3 self-start max-lg:hidden lg:sticky lg:top-5">
      <section className="glass p-5">
        <Link to="/@{$username}" params={{ username: account.username }} className="flex items-center gap-3.5">
          <Avatar person={account} className="size-14 rounded-xl text-xl" />
          <span className="min-w-0">
            <span className="block truncate text-xl font-semibold tracking-tight">{account.name}</span>
            <span className="block truncate text-white/80">@{account.username}</span>
          </span>
        </Link>
        <div className="mt-6 flex gap-10">
          <Figure
            value={number(data.profile.followers_count, locale)}
            label={t('profile.followers', { count: data.profile.followers_count })}
          />
          <Figure value={number(data.profile.following_count, locale)} label={t('profile.followingCount')} />
        </div>
      </section>
      {records.length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold">{t('profile.records')}</h2>
          <ul className="mt-2 divide-y divide-line">
            {records.map((record) => (
              <li key={record.id} className="flex items-baseline justify-between gap-3 py-2.5">
                <span className="min-w-0 truncate text-mute">{record.exercise.name}</span>
                <span className="display text-2xl whitespace-nowrap">{weight(pick(record, unit), unit, locale)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  )
}

export function Timeline({ account, explore = false }: { account: Account; explore?: boolean }) {
  const { t } = useSession()
  const { data } = useSuspenseQuery(homeQuery(explore))
  return (
    <div className="grid mx-auto w-full max-w-6xl gap-3 py-2 md:py-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="grid min-w-0 content-start gap-3">
        <h1 className={explore ? 'display px-1 pt-2 pb-4 text-5xl text-white sm:text-6xl' : 'sr-only'}>{explore ? t('nav.explore') : t('nav.start')}</h1>
        {!explore && <LiveStrip live={data.live} />}
        {data.posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
        {data.posts.length === 0 && (
          <section className="card grid justify-items-start gap-4 p-6 sm:p-8">
            <p className="max-w-[48ch] text-lg">{explore ? t('home.quiet') : t('home.empty')}</p>
            {!explore && (
              <Link to="/explore" className="btn btn-main">
                {t('nav.explore')}
              </Link>
            )}
          </section>
        )}
      </div>
      <Me account={account} />
    </div>
  )
}
