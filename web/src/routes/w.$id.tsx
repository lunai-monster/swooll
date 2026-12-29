import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { Figure } from '~/features/workouts/Figure'
import { workoutQuery } from '~/features/workouts/queries'
import { SetBars } from '~/features/workouts/SetBars'
import { groupByExercise, heaviestSet, inOrder } from '~/features/workouts/sets'
import { clock, weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'
import { pick, volume } from '~/lib/weight'
import { CheerButtons, FlyingCheers } from './-workout/Cheers'
import { CurrentSet } from './-workout/CurrentSet'
import { Logger } from './-workout/Logger'
import { Share } from './-workout/Share'
import { useNow } from './-workout/useNow'
import { useWorkoutChannel } from './-workout/useWorkoutChannel'
import { WorkoutHeader } from './-workout/WorkoutHeader'

export const Route = createFileRoute('/w/$id')({
  loader: ({ context, params }) => context.queryClient.query({ ...workoutQuery(params.id), staleTime: 'static' }),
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

function WorkoutPage() {
  const { id } = Route.useParams()
  const { account, t, locale, unit } = useSession()
  const { data: workout } = useSuspenseQuery({
    ...workoutQuery(id),
    refetchInterval: (query) => (query.state.data?.live ? (account ? 20_000 : 5000) : false),
  })
  const channel = useWorkoutChannel(id, workout.live && account !== null)
  const now = useNow(workout.live)
  const sets = inOrder(workout.sets)
  const best = heaviestSet(sets)
  const shown = workout.live ? sets.at(-1) : best
  const elapsed = (workout.finished_at ? Date.parse(workout.finished_at) : now) - Date.parse(workout.started_at)
  const mine = account?.id === workout.user.id
  const logging = mine && workout.live
  const rest = channel.restEndsAt ? channel.restEndsAt - now : 0

  return (
    <article data-morph={`workout-${workout.id}`} data-hero className="relative isolate flex flex-1 flex-col justify-between gap-10 overflow-hidden px-4 pt-22 pb-6 md:px-8 md:pb-8">
      <Dither frame="page"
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
      <WorkoutHeader workout={workout} viewers={channel.connected ? channel.viewers : 0} />

      <CurrentSet shown={shown} live={workout.live} className={logging ? 'max-md:mt-44' : 'max-md:mt-32'} />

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
          {workout.live && !mine ? <CheerButtons connected={channel.connected} onCheer={channel.cheer} /> : null}
          <FlyingCheers cheers={channel.cheers} />
        </div>
      </section>
    </article>
  )
}
