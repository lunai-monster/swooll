import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Figure, LiveBadge, LoadedBar, PrBadge, SetRow } from '~/components/Workout'
import { clock, weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { workoutQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import type { WorkoutSet } from '~/lib/types'
import { useNow } from '~/lib/useNow'
import { useWorkoutChannel } from '~/lib/useWorkoutChannel'
import { pick, volume } from '~/lib/weight'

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
  const rest = channel.restEndsAt ? channel.restEndsAt - now : 0

  return (
    <div className="wrap py-8 lg:py-12">
      <header className="flex flex-wrap items-center justify-between gap-6">
        <div className="min-w-0">
          <Link
            to="/@{$username}"
            params={{ username: workout.user.username }}
            className="flex items-center gap-3 font-bold hover:underline"
          >
            <Avatar person={workout.user} />
            {workout.user.name}
          </Link>
          <h1 className="display mt-4 text-5xl break-words sm:text-7xl">{workout.title ?? t('workout.untitled')}</h1>
        </div>
        {workout.live && (
          <div className="flex items-center gap-4">
            {channel.connected && channel.viewers > 0 && (
              <span className="text-mute">{t('workout.watching', { count: channel.viewers })}</span>
            )}
            <LiveBadge />
          </div>
        )}
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[7fr_5fr] lg:items-start lg:gap-14">
        <section className="knurl relative overflow-clip rounded-xl bg-floor p-6 sm:p-10 lg:sticky lg:top-8" aria-live="polite">
          {shown ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-lg text-mute">
                  {workout.live ? t('workout.now') : t('workout.top')}:{' '}
                  <b className="text-chalk">{shown.exercise.name}</b>
                </p>
                {shown.is_pr && <PrBadge />}
              </div>
              <p
                key={shown.id}
                className="display land tabular my-4 text-center text-[clamp(4.5rem,13vw,10rem)] leading-[1.15] whitespace-nowrap"
              >
                {weight(pick(shown, unit), unit, locale)}
                <span className="ml-[0.2em] text-[0.35em] text-mute">× {shown.reps}</span>
              </p>
              <LoadedBar total={pick(shown, unit)} unit={unit} />
            </>
          ) : (
            <p className="py-16 text-center text-lg text-mute">
              {workout.live ? t('workout.waiting') : t('workout.empty')}
            </p>
          )}

          <div className="mt-10 flex flex-wrap justify-between gap-6">
            <Figure big value={clock(elapsed)} label={t('workout.time')} />
            <Figure big value={weight(volume(workout, unit), unit, locale)} label={t('workout.lifted')} />
            <Figure big value={String(workout.sets_count)} label={t('workout.sets')} />
          </div>

          {rest > 0 && (
            <p className="mt-6 rounded-md bg-rack px-4 py-3 font-bold">
              {t('workout.rest')} <span className="tabular">{clock(rest)}</span>
            </p>
          )}

          {channel.cheers.map((cheer) => (
            <span
              key={cheer.key}
              aria-hidden="true"
              className="cheer pointer-events-none absolute bottom-16 text-5xl"
              style={{ left: `${cheer.left}%`, ['--turn' as string]: `${cheer.turn}deg` }}
            >
              {cheer.emoji}
            </span>
          ))}

          {workout.live && account?.id !== workout.user.id && (
            <div className="mt-8 border-t border-edge pt-6">
              {account ? (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <span className="font-bold">{t('workout.cheer')}</span>
                  <span className="flex gap-2">
                    {CHEERS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        disabled={!channel.connected}
                        aria-label={t('workout.cheerWith', { emoji })}
                        onClick={() => channel.cheer(emoji)}
                        className="grid size-12 place-items-center rounded-full bg-rack text-2xl transition-transform hover:scale-110 active:scale-90 disabled:opacity-40"
                      >
                        {emoji}
                      </button>
                    ))}
                  </span>
                </div>
              ) : (
                <Link to="/login" className="btn btn-main">
                  {t('workout.cheerLogin')}
                </Link>
              )}
            </div>
          )}
        </section>

        <div className="grid gap-10">
          {groupByExercise(sets).map((group) => (
            <section key={group[0]!.exercise.id}>
              <h2 className="text-2xl font-bold">{group[0]!.exercise.name}</h2>
              <ol className="mt-2 divide-y divide-edge">
                {group.map((set, index) => (
                  <SetRow key={set.id} set={set} order={index + 1} top={best ? pick(best, unit) : 0} unit={unit} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
