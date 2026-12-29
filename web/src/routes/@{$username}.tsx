import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { PostCard } from '~/components/Post'
import { Figure, Loadout, WorkoutCard } from '~/components/Workout'
import { month, number, weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { profileQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import type { Profile } from '~/lib/types'
import { pick } from '~/lib/weight'
import { setFollow } from '~/server/functions'

export const Route = createFileRoute('/@{$username}')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(profileQuery(params.username)),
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

function FollowButton({ profile }: { profile: Profile }) {
  const { account, t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const follow = useMutation({
    mutationFn: async (active: boolean) => {
      const result = await setFollow({ data: { id: profile.username, active } })
      if (!result.ok) throw new Error(result.error.code)
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['profile', profile.username] }),
        client.invalidateQueries({ queryKey: ['home'] }),
      ]),
  })
  if (account?.id === profile.id) return null
  const active = follow.isPending ? follow.variables : profile.followed_by_me
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={follow.isPending}
      onClick={() => (account ? follow.mutate(!profile.followed_by_me) : navigate({ to: '/login' }))}
      className={`btn ${active ? 'glass rounded-xl' : 'btn-white'}`}
    >
      {active ? t('profile.following') : t('profile.follow')}
    </button>
  )
}

function ProfilePage() {
  const { username } = Route.useParams()
  const { data } = useSuspenseQuery(profileQuery(username))
  const { t, locale, unit } = useSession()
  const { profile, posts, workouts } = data
  const records = [...data.records].sort((a, b) => b.weight_kg - a.weight_kg)
  const [tab, setTab] = useState<'posts' | 'workouts'>(posts.length || !workouts.length ? 'posts' : 'workouts')

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-3">
      <section className="flex flex-wrap items-end justify-between gap-x-10 gap-y-7 px-1 pt-8 pb-8 text-white md:pt-20 md:pb-12">
        <div className="min-w-0">
          <Avatar person={profile} className="size-20 rounded-2xl text-3xl sm:size-24 sm:text-4xl" />
          <h1 className="display mt-5 text-5xl break-words sm:text-7xl">{profile.name}</h1>
          <p className="mt-2 text-white/85">
            @{profile.username} · {t('profile.since', { date: month(profile.created_at, locale) })}
          </p>
          {profile.bio && <p className="mt-4 max-w-[55ch] text-lg whitespace-pre-line">{profile.bio}</p>}
        </div>
        <div className="glass flex flex-wrap items-center gap-x-9 gap-y-5 p-5 max-sm:w-full">
          <Figure
            value={number(profile.followers_count, locale)}
            label={t('profile.followers', { count: profile.followers_count })}
          />
          <Figure value={number(profile.following_count, locale)} label={t('profile.followingCount')} />
          <FollowButton profile={profile} />
        </div>
      </section>

      {records.length > 0 && (
        <section className="grid gap-3">
          <h2 className="px-1 text-xl font-semibold tracking-tight text-white">{t('profile.records')}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {records.map((record) => (
              <li key={record.id} className="card p-5">
                <p className="truncate font-semibold">{record.exercise.name}</p>
                <p className="display mt-6 text-4xl">
                  {weight(pick(record, unit), unit, locale)}
                  <span className="ml-1.5 text-xl text-mute">× {record.reps}</span>
                </p>
                <div className="mt-1.5 text-sm">
                  <Loadout total={pick(record, unit)} unit={unit} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-5 w-full max-w-3xl">
        <div role="tablist" className="glass inline-flex gap-1 p-1">
          {(['posts', 'workouts'] as const).map((value) => (
            <button
              key={value}
              id={`tab-${value}`}
              type="button"
              role="tab"
              aria-selected={tab === value}
              aria-controls="panel"
              onClick={() => setTab(value)}
              className="min-h-10 rounded-xl px-5 font-semibold text-white/85 hover:text-white aria-selected:bg-white aria-selected:text-ink"
            >
              {t(`profile.${value}`)}
            </button>
          ))}
        </div>
        <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-3 grid gap-3">
          {tab === 'posts' &&
            (posts.length ? (
              posts.map((post) => <PostCard key={post.id} post={post} />)
            ) : (
              <p className="card p-6 text-mute">{t('profile.noPosts')}</p>
            ))}
          {tab === 'workouts' &&
            (workouts.length ? (
              workouts.map((workout) => <WorkoutCard key={workout.id} workout={workout} />)
            ) : (
              <p className="card p-6 text-mute">{t('profile.noWorkouts')}</p>
            ))}
        </div>
      </section>
    </div>
  )
}
