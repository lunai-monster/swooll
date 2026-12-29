import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import { PostTile } from '~/components/Post'
import { WorkoutTile } from '~/components/Workout'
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
      className={`btn ${active ? 'btn-soft' : 'btn-main'}`}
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
    <div className="mx-auto w-full max-w-[60rem] md:px-5 md:pt-8">
      <section className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-4 px-4 pt-5 md:gap-x-20 md:px-10">
        <Avatar person={profile} className="size-20 text-3xl md:row-span-3 md:size-38 md:text-6xl" />
        <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
          <h1 className="min-w-0 text-2xl font-bold tracking-tight break-words">{profile.name}</h1>
          <FollowButton profile={profile} />
        </div>
        <p className="flex flex-wrap gap-x-8 gap-y-1 max-md:col-span-2">
          <span>
            <b className="font-bold">{number(profile.followers_count, locale)}</b>{' '}
            {t('profile.followers', { count: profile.followers_count })}
          </span>
          <span>
            <b className="font-bold">{number(profile.following_count, locale)}</b> {t('profile.followingCount')}
          </span>
        </p>
        <div className="max-md:col-span-2">
          <p className="text-mute">
            @{profile.username} · {t('profile.since', { date: month(profile.created_at, locale) })}
          </p>
          {profile.bio && <p className="mt-1 max-w-[55ch] whitespace-pre-line">{profile.bio}</p>}
        </div>
      </section>

      {records.length > 0 && (
        <section className="mt-8 px-4 md:px-10">
          <h2 className="text-sm font-bold">{t('profile.records')}</h2>
          <ul className="mt-3 flex gap-5 overflow-x-auto pb-1">
            {records.map((record) => (
              <li key={record.id} className="grid w-24 shrink-0 justify-items-center gap-2 text-center text-sm">
                <span className="grid size-22 place-items-center rounded-full border-2 border-glow bg-night font-bold">
                  <span>
                    <span className="block text-base whitespace-nowrap">{weight(pick(record, unit), unit, locale)}</span>
                    <span className="text-mute">× {record.reps}</span>
                  </span>
                </span>
                <span className="line-clamp-2">{record.exercise.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8 border-t border-line">
        <div role="tablist" className="flex justify-center gap-10">
          {(['posts', 'workouts'] as const).map((value) => (
            <button
              key={value}
              id={`tab-${value}`}
              type="button"
              role="tab"
              aria-selected={tab === value}
              aria-controls="panel"
              onClick={() => setTab(value)}
              className="-mt-px flex min-h-13 items-center gap-2 border-t-2 border-transparent px-2 font-bold text-mute hover:text-ink aria-selected:border-glow aria-selected:text-ink"
            >
              <Icon name={value === 'posts' ? 'grid' : 'barbell'} className="size-4.5" />
              {t(`profile.${value}`)}
            </button>
          ))}
        </div>
        <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          <div className="grid grid-cols-3 gap-0.5 md:gap-1">
            {tab === 'posts'
              ? posts.map((post) => <PostTile key={post.id} post={post} />)
              : workouts.map((workout) => <WorkoutTile key={workout.id} workout={workout} />)}
          </div>
          {(tab === 'posts' ? posts : workouts).length === 0 && (
            <p className="px-4 py-12 text-center text-mute">
              {tab === 'posts' ? t('profile.noPosts') : t('profile.noWorkouts')}
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
