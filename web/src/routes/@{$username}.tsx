import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/dither/Dither'
import { profileQuery } from '~/features/people/queries'
import { blend } from '~/features/posts/blend'
import { Mosaic } from '~/features/posts/Mosaic'
import { useSession } from '~/features/session/useSession'
import { Figure } from '~/features/workouts/Figure'
import { Load } from '~/features/workouts/Load'
import { month, number, weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'
import { pick } from '~/lib/weight'
import { Calendar } from './-profile/Calendar'
import { FollowButton } from './-profile/FollowButton'
import { MessageButton } from './-profile/MessageButton'

export const Route = createFileRoute('/@{$username}')({
  loader: ({ context, params }) => context.queryClient.query({ ...profileQuery(params.username), staleTime: 'static' }),
  head: ({ loaderData, match: { context } }) => {
    if (!loaderData) return {}
    const { profile } = loaderData
    const { t } = translator(context.session.locale)
    return seo(context.session, {
      title: `${profile.name} (@${profile.username}) · Swooll`,
      description: profile.bio || t('profile.description', { name: profile.name }),
      path: `/@${profile.username}`,
    })
  },
  component: ProfilePage,
})

function ProfilePage() {
  const { username } = Route.useParams()
  const { data } = useSuspenseQuery(profileQuery(username))
  const { t, locale, unit, account } = useSession()
  const { profile, posts, workouts } = data
  const records = [...data.records].sort((a, b) => b.weight_kg - a.weight_kg)
  const [tab, setTab] = useState<'all' | 'posts' | 'workouts'>('all')
  const tiles = blend(tab === 'workouts' ? [] : posts, tab === 'posts' ? [] : workouts).slice(0, 24)

  return (
    <>
      <section className="relative isolate grid items-end gap-x-12 gap-y-10 overflow-hidden px-4 pt-24 pb-8 md:min-h-[min(32rem,60dvh)] md:px-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Dither frame="banner" kind="ridge" seed={profile.id} level={0.75} clear="left bottom top" bright moving className="absolute inset-0 -z-10" />
        <div className="min-w-0">
          {profile.avatar_url && <Avatar person={profile} className="mb-6 size-28" />}
          <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
            <Figure
              value={number(profile.followers_count, locale)}
              label={t('profile.followers', { count: profile.followers_count })}
            />
            <Figure value={number(profile.following_count, locale)} label={t('profile.followingCount')} />
            <FollowButton profile={profile} />
            {account && account.id !== profile.id && <MessageButton username={profile.username} />}
          </div>
          <h1
            className={`display mt-8 break-words ${profile.name.length > 16 ? 'text-headline' : 'text-hero'}`}
          >
            {profile.name}
          </h1>
          {profile.bio && <p className="mt-5 max-w-[45ch] text-xl/snug whitespace-pre-line">{profile.bio}</p>}
          <p className="mt-3">
            @{profile.username} · {t('profile.since', { date: month(profile.created_at, locale) })}
          </p>
        </div>
        {records.length > 0 && (
          <section className="panel p-5 md:p-6">
            <h2 className="font-semibold">{t('profile.records')}</h2>
            <ul className="mt-3 divide-y divide-line">
              {records.slice(0, 5).map((record) => (
                <li key={record.id} className="flex items-end justify-between gap-4 py-3 last:pb-0">
                  <span className="min-w-0 text-sm text-mute">
                    <span className="block truncate text-base text-ink">{record.exercise.name}</span>× {record.reps}
                  </span>
                  <span className="figure text-4xl"><Load value={weight(pick(record, unit), unit, locale)} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>

      {workouts.length > 0 && (
        <div className="px-4 pt-6 md:px-8">
          <Calendar workouts={workouts} full={workouts.length >= 50} />
        </div>
      )}
      <section className="px-4 pt-6 pb-12 md:px-8">
        <div role="tablist" className="mb-5 flex gap-5 md:gap-8">
          {(['all', 'posts', 'workouts'] as const).map((value) => (
            <button
              key={value}
              id={`tab-${value}`}
              type="button"
              role="tab"
              aria-selected={tab === value}
              aria-controls="panel"
              onClick={() => setTab(value)}
              className="flex min-h-12 items-center text-xl title text-mute md:text-2xl hover:text-ink aria-selected:text-ink"
            >
              {t(`profile.${value}`)}
            </button>
          ))}
        </div>
        <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          <Mosaic tiles={tiles} />
          {tiles.length === 0 && (
            <p className="py-8 text-lg text-mute">
              {tab === 'workouts' ? t('profile.noWorkouts') : t('profile.noPosts')}
            </p>
          )}
        </div>
      </section>
    </>
  )
}
