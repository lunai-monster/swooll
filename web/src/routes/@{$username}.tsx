import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { PostCard } from '~/components/Post'
import { LoadedBar, WorkoutCard } from '~/components/Workout'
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
    onSettled: () => client.invalidateQueries({ queryKey: ['profile', profile.username] }),
  })
  if (account?.id === profile.id) return null
  const active = follow.isPending ? follow.variables : profile.followed_by_me
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={follow.isPending}
      onClick={() => (account ? follow.mutate(!profile.followed_by_me) : navigate({ to: '/login' }))}
      className={`btn ${active ? 'btn-line' : 'btn-main'}`}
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
    <>
      <section className="knurl">
        <div className="wrap grid gap-8 py-10 lg:grid-cols-[auto_1fr_auto] lg:items-end lg:gap-10 lg:py-16">
          <Avatar person={profile} className="size-32 text-5xl lg:size-44 lg:text-7xl" />
          <div className="min-w-0">
            <h1 className="display text-[clamp(3rem,8vw,7rem)] break-words">{profile.name}</h1>
            <p className="mt-2 text-lg text-mute">@{profile.username}</p>
            {profile.bio && <p className="mt-4 max-w-[60ch] text-lg whitespace-pre-line">{profile.bio}</p>}
            <p className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
              <span>
                <b className="tabular">{number(profile.followers_count, locale)}</b>{' '}
                {t('profile.followers', { count: profile.followers_count })}
              </span>
              <span>
                <b className="tabular">{number(profile.following_count, locale)}</b> {t('profile.followingCount')}
              </span>
              <span className="text-mute">{t('profile.since', { date: month(profile.created_at, locale) })}</span>
            </p>
          </div>
          <FollowButton profile={profile} />
        </div>
      </section>

      {records.length > 0 && (
        <section className="wrap py-10">
          <h2 className="display text-3xl">{t('profile.records')}</h2>
          <ul className="-mx-5 mt-6 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-3">
            {records.map((record) => (
              <li key={record.id} className="w-72 shrink-0 snap-start rounded-lg bg-floor p-6">
                <p className="truncate font-bold">{record.exercise.name}</p>
                <p className="display tabular mt-2 mb-4 text-5xl">
                  {weight(pick(record, unit), unit, locale)}
                  <span className="ml-2 text-xl text-mute">× {record.reps}</span>
                </p>
                <LoadedBar total={pick(record, unit)} unit={unit} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap max-w-3xl! py-6">
        <div role="tablist" className="flex gap-8 border-b border-edge">
          {(['posts', 'workouts'] as const).map((value) => (
            <button
              key={value}
              id={`tab-${value}`}
              type="button"
              role="tab"
              aria-selected={tab === value}
              aria-controls="panel"
              onClick={() => setTab(value)}
              className="display -mb-px border-b-4 border-transparent py-3 text-2xl text-mute hover:text-chalk aria-selected:border-glow aria-selected:text-chalk"
            >
              {t(`profile.${value}`)}
            </button>
          ))}
        </div>
        <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === 'posts' ? (
            posts.length ? (
              posts.map((post) => <PostCard key={post.id} post={post} />)
            ) : (
              <p className="py-12 text-mute">{t('profile.noPosts')}</p>
            )
          ) : workouts.length ? (
            <div className="grid gap-4 py-8">
              {workouts.map((workout) => (
                <WorkoutCard key={workout.id} workout={workout} />
              ))}
            </div>
          ) : (
            <p className="py-12 text-mute">{t('profile.noWorkouts')}</p>
          )}
        </div>
      </section>
    </>
  )
}
