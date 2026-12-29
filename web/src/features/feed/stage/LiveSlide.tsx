import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { Load } from '~/features/workouts/Load'
import { latestSet } from '~/features/workouts/sets'
import type { Workout } from '~/features/workouts/types'
import { weight } from '~/lib/format'
import { pick } from '~/lib/weight'
import { Bars, NUMBER } from './Lift'
import { Slide } from './Slide'

export function LiveSlide({ workout }: { workout: Workout }) {
  const { t, unit, locale } = useSession()
  const last = latestSet(workout.sets)
  return (
    <Slide morph={`workout-${workout.id}`}>
      <Dither frame="screen"
        kind="vortex"
        seed={workout.id}
        level={(last?.weight_kg ?? 0) / 200}
        at={[0.76, 0.4]}
        clear="half top"
        moving
        nova={last?.is_pr}
        pulse={workout.sets.length}
        className="absolute inset-0 -z-10"
      />
      <h2 className="flex items-center gap-2.5 text-lg font-semibold">
        <i className="beat size-2.5 rounded-full bg-white" />
        {t('home.live')}
      </h2>
      <div className="grid flex-1 content-end gap-5 lg:grid-cols-2 lg:items-end lg:gap-8">
      <Link to="/w/$id" params={{ id: workout.id }} className="flex flex-col">
        <span className="flex items-center gap-3 font-semibold">
          <Avatar person={workout.user} className="size-12 text-lg" />
          {workout.user.name}
        </span>{' '}
        <span className={`${NUMBER} mt-4`}>
          {last ? <Load value={weight(pick(last, unit), unit, locale)} /> : (workout.title ?? t('workout.untitled'))}
        </span>
        {last && (
          <>
            {' '}
            <span className="mt-3 text-xl">
              × {last.reps}, {last.exercise.name}
            </span>
          </>
        )}
      </Link>
      <Bars workout={workout} />
      </div>
    </Slide>
  )
}
