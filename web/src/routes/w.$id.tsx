import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/Dither'
import { FormError } from '~/components/Form'
import { Logger } from '~/components/Logger'
import { Figure, LiveBadge, Load, Loadout, PrBadge, SetBars } from '~/components/Workout'
import { clock, weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { workoutQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import type { WorkoutSet } from '~/lib/types'
import { useAction } from '~/lib/useAction'
import { useNow } from '~/lib/useNow'
import { useWorkoutChannel } from '~/lib/useWorkoutChannel'
import { pick, volume } from '~/lib/weight'
import { createPost } from '~/server/functions'

const CHEERS = ['💪', '🔥', '👏', '🚀', '🐐']

export const Route = createFileRoute('/w/$id')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(workoutQuery(params.id)),
  head: ({ loaderData: workout, match: { context } }) => {
    if (!workout) return {}
    const { session } = context
    const { t } = translator(session.locale)
    return seo(session, {
      title: `${workout.title ?? t('workout.untitled')} · ${workout.user.name}`,
      description: t('workout.description', {
        sets: workout.sets_count,
        volume: weight(workout.volume_kg, 'kg', session.locale),
        name: workout.user.name,
      }),
      path: `/w/${workout.id}`,
      hidden: workout.visibility !== 'public',
    })
  },
  component: WorkoutPage,
})

function groupByExercise(sets: WorkoutSet[]) {
  const groups = new Map<string, WorkoutSet[]>()
  for (const set of sets) groups.set(set.exercise.id, [...(groups.get(set.exercise.id) ?? []), set])
  return [...groups.values()]
}

function Share({ id }: { id: string }) {
  const { t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const share = useAction(
    () => createPost({ data: { body: '', visibility: 'public', media_ids: [], workout_id: id } }),
    async (post) => {
      await client.invalidateQueries({ queryKey: ['home'] })
      await navigate({ to: '/p/$id', params: { id: post.id } })
    },
  )
  return (
    <div className="grid gap-3">
      <FormError error={share.error} />
      <button type="button" disabled={share.pending} onClick={() => share.run()} className="btn btn-main min-h-13 text-lg">
        {t('log.share')}
      </button>
    </div>
  )
}

function WorkoutPage() {
  const { id } = Route.useParams()
  const { account, t, locale, unit } = useSession()
  const { data: workout } = useSuspenseQuery({
    ...workoutQuery(id),
    refetchInterval: (query) => (query.state.data?.live ? (account ? 20_000 : 5000) : false),
  })
  const channel = useWorkoutChannel(id, workout.live && account !== null)
  const now = useNow(workout.live)
  const sets = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const best = sets.reduce<WorkoutSet | undefined>((top, set) => (top && top.weight_kg >= set.weight_kg ? top : set), undefined)
  const shown = workout.live ? sets.at(-1) : best
  const elapsed = (workout.finished_at ? Date.parse(workout.finished_at) : now) - Date.parse(workout.started_at)
  const mine = account?.id === workout.user.id
  const logging = mine && workout.live
  const rest = channel.restEndsAt ? channel.restEndsAt - now : 0

  return (
    <article data-morph={`workout-${workout.id}`} data-hero className="relative isolate flex flex-1 flex-col justify-between gap-10 overflow-hidden px-4 pt-22 pb-6 md:px-8 md:pb-8">
      <Dither
        kind="vortex"
        seed={workout.id}
        level={0.2 + (shown?.weight_kg ?? 0) / 220}
        at={[0.77, logging ? 0.24 : 0.38]}
        clear="half top"
        moving={workout.live}
        pulse={sets.length * 1000 + (channel.cheers.at(-1)?.key ?? 0)}
        nova={shown?.is_pr}
        className="absolute inset-0 -z-10"
      />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Avatar person={workout.user} className="size-12 text-lg" />
          <div>
            <Link to="/@{$username}" params={{ username: workout.user.username }} className="font-semibold hover:underline">
              {workout.user.name}
            </Link>
            <h1 className="break-words">{workout.title ?? t('workout.untitled')}</h1>
          </div>
        </div>
        {workout.live && (
          <div className="flex items-center gap-2">
            <LiveBadge />
            {channel.connected && channel.viewers > 0 && (
              <span className="rounded-md bg-page px-2.5 py-1 text-sm font-semibold">
                {t('workout.watching', { count: channel.viewers })}
              </span>
            )}
          </div>
        )}
      </header>

      <section aria-live="polite" className={logging ? 'max-md:mt-44' : 'max-md:mt-32'}>
        {shown ? (
          <>
            <p className="flex flex-wrap items-center gap-3 text-xl">
              <span>
                {workout.live ? t('workout.now') : t('workout.top')}: <b className="font-semibold">{shown.exercise.name}</b>
              </span>
              {shown.is_pr && <PrBadge />}
            </p>
            <p key={shown.id} className="figure land mt-2 text-score">
              <Load value={weight(pick(shown, unit), unit, locale)} />
              <span className="mt-[0.5em] block text-[0.32em]">× {shown.reps}</span>
            </p>
            <div className="mt-4 text-lg">
              <Loadout total={pick(shown, unit)} unit={unit} />
            </div>
          </>
        ) : (
          <p className="display max-w-[14ch] text-headline">
            {workout.live ? t('workout.waiting') : t('workout.empty')}
          </p>
        )}
      </section>

      <section className="grid items-end gap-3 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex gap-6 overflow-x-auto panel p-5 empty:hidden max-lg:order-2">
          {groupByExercise(sets).map((group) => (
            <div key={group[0]!.exercise.id} className="min-w-fit flex-1">
              <h2 className="mb-3 font-semibold">{group[0]!.exercise.name}</h2>
              <SetBars sets={group} top={best ? pick(best, unit) : 0} unit={unit} />
            </div>
          ))}
        </div>
        <div className={`relative grid panel gap-5 p-5 ${logging ? 'lg:-mt-72' : ''}`}>
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-4">
            <Figure value={clock(elapsed)} label={t('workout.time')} />
            <Figure value={weight(volume(workout, unit), unit, locale)} label={t('workout.lifted')} />
            <Figure value={String(workout.sets_count)} label={t('workout.sets')} />
          </div>
          {rest > 0 && (
            <p className="rounded-lg bg-soft px-4 py-3 font-semibold">
              {t('workout.rest')} {clock(rest)}
            </p>
          )}
          {logging && <Logger workout={workout} rest={channel.rest} />}
          {mine && !workout.live && sets.length > 0 && <Share id={workout.id} />}
          {workout.live &&
            !mine &&
            (account ? (
              <div role="group" aria-label={t('workout.cheer')} className="grid grid-cols-5 gap-2">
                {CHEERS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    disabled={!channel.connected}
                    aria-label={t('workout.cheerWith', { emoji })}
                    onClick={() => channel.cheer(emoji)}
                    className="grid h-14 place-items-center rounded-lg bg-volt text-3xl transition hover:bg-glow active:scale-90 disabled:opacity-40"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            ) : (
              <Link to="/login" className="btn btn-main w-full">
                {t('workout.cheerLogin')}
              </Link>
            ))}
          {channel.cheers.map((cheer) => (
            <span
              key={cheer.key}
              aria-hidden="true"
              className="cheer pointer-events-none absolute bottom-24 text-6xl"
              style={{ left: `${cheer.left}%`, ['--turn' as string]: `${cheer.turn}deg` }}
            >
              {cheer.emoji}
            </span>
          ))}
        </div>
      </section>
    </article>
  )
}
