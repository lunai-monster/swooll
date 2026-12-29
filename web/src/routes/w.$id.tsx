import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dots, Figure, LiveBadge, Loadout, PrBadge, SetRow } from '~/components/Workout'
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
    <div className="flex flex-1 flex-col justify-between gap-10">
      <section className="grid items-start gap-8 pt-4 text-white lg:grid-cols-[minmax(0,1fr)_24rem] lg:pt-10">
        <div className="px-1" aria-live="polite">
          <Link
            to="/@{$username}"
            params={{ username: workout.user.username }}
            className="inline-flex items-center gap-3 font-semibold hover:underline"
          >
            <Avatar person={workout.user} />
            {workout.user.name}
          </Link>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight break-words sm:text-3xl">
            {workout.title ?? t('workout.untitled')}
          </h1>
          {shown ? (
            <div className="mt-8 lg:mt-14">
              <p className="flex flex-wrap items-center gap-3 text-lg">
                <span>
                  {workout.live ? t('workout.now') : t('workout.top')}: <b className="font-bold">{shown.exercise.name}</b>
                </span>
                {shown.is_pr && <PrBadge />}
              </p>
              <p key={shown.id} className="display land mt-2 text-[clamp(4rem,11vw,9.5rem)] font-light whitespace-nowrap">
                {weight(pick(shown, unit), unit, locale)}
                <span className="ml-[0.4em] text-[0.35em]">× {shown.reps}</span>
              </p>
              <div className="mt-3 text-lg">
                <Loadout total={pick(shown, unit)} unit={unit} />
              </div>
            </div>
          ) : (
            <p className="mt-10 max-w-[30ch] text-2xl">{workout.live ? t('workout.waiting') : t('workout.empty')}</p>
          )}
        </div>

        <aside className="glass relative grid gap-6 p-5 sm:p-6">
          {workout.live && (
            <div className="flex items-center justify-between gap-4">
              <LiveBadge />
              {channel.connected && channel.viewers > 0 && (
                <span>{t('workout.watching', { count: channel.viewers })}</span>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-4">
            <Figure value={clock(elapsed)} label={t('workout.time')} />
            <Figure value={weight(volume(workout, unit), unit, locale)} label={t('workout.lifted')} />
            <Figure value={String(workout.sets_count)} label={t('workout.sets')} />
          </div>
          {rest > 0 && (
            <p className="rounded-xl bg-white/15 px-4 py-3 font-semibold">
              {t('workout.rest')} {clock(rest)}
            </p>
          )}
          {workout.live && account?.id !== workout.user.id && (
            <div className="border-t border-white/20 pt-5">
              {account ? (
                <>
                  <p className="mb-3 font-semibold">{t('workout.cheer')}</p>
                  <div className="grid grid-cols-5 gap-2">
                    {CHEERS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        disabled={!channel.connected}
                        aria-label={t('workout.cheerWith', { emoji })}
                        onClick={() => channel.cheer(emoji)}
                        className="grid h-13 place-items-center rounded-xl bg-white/15 text-2xl transition hover:bg-white/30 active:scale-90 disabled:opacity-40"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <Link to="/login" className="btn btn-white w-full">
                  {t('workout.cheerLogin')}
                </Link>
              )}
            </div>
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
        </aside>
      </section>

      {sets.length > 0 && (
        <div className="grid items-stretch gap-3 lg:grid-cols-2">
          {groupByExercise(sets).map((group) => (
            <section key={group[0]!.exercise.id} className="card grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 sm:p-6 lg:only:col-span-2">
              <div className="flex flex-col justify-between gap-5">
                <h2 className="text-xl font-semibold tracking-tight">{group[0]!.exercise.name}</h2>
                <Dots sets={group} unit={unit} className="h-28" />
              </div>
              <ol className="self-end">
                {group.map((set, index) => (
                  <SetRow key={set.id} set={set} order={index + 1} top={best ? pick(best, unit) : 0} unit={unit} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
