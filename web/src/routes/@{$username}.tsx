import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Calendar } from '~/components/Calendar'
import { Dither } from '~/components/Dither'
import { FormError } from '~/components/Form'
import { Icon } from '~/components/Icon'
import { blend, Mosaic } from '~/components/Mosaic'
import { Figure, Load } from '~/components/Workout'
import { month, number, weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { profileQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import type { Profile } from '~/lib/types'
import { pick } from '~/lib/weight'
import { useAction } from '~/lib/useAction'
import { openConversation, setFollow } from '~/server/functions'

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
  if (account?.id === profile.id)
    return (
      <Link to="/settings" className="btn btn-white">
        {t('settings.edit')}
      </Link>
    )
  const active = follow.isPending ? follow.variables : profile.followed_by_me
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={follow.isPending}
      onClick={() => (account ? follow.mutate(!profile.followed_by_me) : navigate({ to: '/login' }))}
      className={`btn ${active ? 'bg-page/80 hover:bg-page' : 'btn-white'}`}
    >
      {active ? t('profile.following') : t('profile.follow')}
    </button>
  )
}

function MessageButton({ username }: { username: string }) {
  const { t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const open = useAction(
    () => openConversation({ data: username }),
    async (conversation) => {
      await client.invalidateQueries({ queryKey: ['conversations'] })
      await navigate({ to: '/messages/$id', params: { id: conversation.id } })
    },
  )
  return (
    <>
      <button type="button" disabled={open.pending} onClick={() => open.run()} className="btn bg-page/80 hover:bg-page">
        <Icon name="comment" className="size-5" />
        {t('profile.message')}
      </button>
      {open.error && (
        <div className="rounded-lg bg-page">
          <FormError error={open.error} />
        </div>
      )}
    </>
  )
}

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
        <Dither kind="ridge" seed={profile.id} level={0.75} clear="left bottom top" bright moving className="absolute inset-0 -z-10" />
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
