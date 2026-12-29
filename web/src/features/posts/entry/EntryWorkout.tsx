import { Link } from '@tanstack/react-router'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { PrBadge } from '~/features/workouts/Badges'
import { Load } from '~/features/workouts/Load'
import { SetBars } from '~/features/workouts/SetBars'
import { heaviestSet, inOrder, ofExercise } from '~/features/workouts/sets'
import type { Workout } from '~/features/workouts/types'
import { weight } from '~/lib/format'
import { pick, volume } from '~/lib/weight'

export function EntryWorkout({ workout }: { workout: Workout }) {
  const { t, unit, locale } = useSession()
  const best = heaviestSet(workout.sets)
  const sets = inOrder(ofExercise(workout.sets, best)).slice(-4)
  return (
    <Link to="/w/$id" params={{ id: workout.id }} data-morph={`workout-${workout.id}`} className="block bg-page">
      <span className="relative isolate flex h-88 flex-col justify-end overflow-hidden px-5 pb-6 @xl:h-104 md:px-7">
        <Dither frame="entry"
          kind="vortex"
          seed={workout.id}
          level={0.3 + (best?.weight_kg ?? 0) / 260}
          at={[0.66, 0.36]}
          clear="bottom"
          nova={best?.is_pr}
          className="absolute inset-0 -z-10"
        />
        <span className="quiet flex items-center gap-3 text-lg font-semibold">
          {best?.exercise.name ?? workout.title ?? t('workout.untitled')}
          {best?.is_pr && <PrBadge />}
        </span>
        <span className="flex flex-wrap items-end justify-between gap-x-6">
          <span className="quiet figure mt-1 text-8xl @xl:text-9xl">
            <Load value={weight(best ? pick(best, unit) : volume(workout, unit), unit, locale)} />
          </span>
          <span className="quiet mb-2 text-mute max-md:hidden">
            {t('workout.lifted')} {weight(volume(workout, unit), unit, locale)}
          </span>
        </span>
      </span>
      {best && <SetBars variant="flush" sets={sets} top={pick(best, unit)} unit={unit} className="h-32 @xl:h-40" />}
    </Link>
  )
}
