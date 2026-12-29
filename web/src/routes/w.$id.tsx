import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/Dither'
import { Figure, LiveBadge, Loadout, PrBadge, SetRow } from '~/components/Workout'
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
    <div className="mx-auto flex w-full max-w-[76rem] flex-1 flex-col justify-center md:p-5">
      <article className="grid overflow-hidden border-line bg-card max-md:border-b md:rounded-card md:border lg:h-[min(48rem,calc(100dvh-2.500rem))] lg:grid-cols-[minmax(0,1fr)_25rem]">
        <section className="@container relative isolate flex flex-col justify-end overflow-hidden max-lg:aspect-square" aria-live="polite">
          <Dither
            seed={workout.id}
            level={(shown?.weight_kg ?? 0) / 200}
            moving={workout.live}
            className="absolute inset-0 -z-10"
          />
          {workout.live && (
            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-4 md:inset-x-6 md:top-6">
              <LiveBadge />
              {channel.connected && channel.viewers > 0 && (
                <span className="rounded-lg bg-page/85 px-2.5 py-1 text-sm font-bold">
                  {t('workout.watching', { count: channel.viewers })}
                </span>
              )}
            </div>
          )}
          <div className="p-[5cqw]">
            {shown ? (
              <>
                <p className="flex flex-wrap items-center gap-3 text-lg">
                  <span>
                    {workout.live ? t('workout.now') : t('workout.top')}: <b className="font-bold">{shown.exercise.name}</b>
                  </span>
                  {shown.is_pr && <PrBadge />}
                </p>
                <p key={shown.id} className="display land mt-1 text-[17cqw] whitespace-nowrap">
                  {weight(pick(shown, unit), unit, locale)}
                  <span className="ml-[0.4em] text-[0.35em]">× {shown.reps}</span>
                </p>
                <div className="mt-2 text-mute">
                  <Loadout total={pick(shown, unit)} unit={unit} />
                </div>
              </>
            ) : (
              <p className="max-w-[24ch] text-2xl">{workout.live ? t('workout.waiting') : t('workout.empty')}</p>
            )}
          </div>
          {channel.cheers.map((cheer) => (
            <span
              key={cheer.key}
              aria-hidden="true"
              className="cheer pointer-events-none absolute bottom-8 text-6xl"
              style={{ left: `${cheer.left}%`, ['--turn' as string]: `${cheer.turn}deg` }}
            >
              {cheer.emoji}
            </span>
          ))}
        </section>

        <section className="flex min-h-0 flex-col border-line lg:border-l">
          <header className="flex items-center gap-3 border-b border-line p-4">
            <Avatar person={workout.user} className="size-10 text-base" />
            <div className="min-w-0">
              <Link
                to="/@{$username}"
                params={{ username: workout.user.username }}
                className="block truncate font-bold hover:underline"
              >
                {workout.user.name}
              </Link>
              <h1 className="truncate text-sm text-mute">{workout.title ?? t('workout.untitled')}</h1>
            </div>
          </header>
          <div className="flex-1 overflow-y-auto p-4">
            {groupByExercise(sets).map((group) => (
              <section key={group[0]!.exercise.id} className="not-first:mt-6">
                <h2 className="mb-1 font-bold">{group[0]!.exercise.name}</h2>
                <ol>
                  {group.map((set, index) => (
                    <SetRow key={set.id} set={set} order={index + 1} top={best ? pick(best, unit) : 0} unit={unit} />
                  ))}
                </ol>
              </section>
            ))}
          </div>
          <footer className="grid gap-4 border-t border-line p-4">
            <div className="flex flex-wrap justify-between gap-x-6 gap-y-4">
              <Figure value={clock(elapsed)} label={t('workout.time')} />
              <Figure value={weight(volume(workout, unit), unit, locale)} label={t('workout.lifted')} />
              <Figure value={String(workout.sets_count)} label={t('workout.sets')} />
            </div>
            {rest > 0 && (
              <p className="rounded-lg bg-soft px-4 py-3 font-bold">
                {t('workout.rest')} {clock(rest)}
              </p>
            )}
            {workout.live &&
              account?.id !== workout.user.id &&
              (account ? (
                <div role="group" aria-label={t('workout.cheer')} className="grid grid-cols-5 gap-2">
                  {CHEERS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      disabled={!channel.connected}
                      aria-label={t('workout.cheerWith', { emoji })}
                      onClick={() => channel.cheer(emoji)}
                      className="grid h-12 place-items-center rounded-lg bg-soft text-2xl transition hover:bg-line active:scale-90 disabled:opacity-40"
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
          </footer>
        </section>
      </article>
    </div>
  )
}
