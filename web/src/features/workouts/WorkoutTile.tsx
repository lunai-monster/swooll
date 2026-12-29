import { Link } from '@tanstack/react-router'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { weight } from '~/lib/format'
import { pick, volume } from '~/lib/weight'
import { LiveBadge } from './Badges'
import { Load } from './Load'
import type { Workout, WorkoutSet } from './types'

export function WorkoutTile({ workout, className = 'aspect-square' }: { workout: Workout; className?: string }) {
  const { t, locale, unit } = useSession()
  const best = workout.sets.reduce<WorkoutSet | undefined>(
    (top, set) => (top && top.weight_kg >= set.weight_kg ? top : set),
    undefined,
  )
  return (
    <Link
      to="/w/$id"
      params={{ id: workout.id }}
      data-morph={`workout-${workout.id}`}
      className={`@container relative isolate flex flex-col justify-end overflow-hidden rounded-card ${className}`}
    >
      <Dither
        kind="vortex"
        seed={workout.id}
        level={(best?.weight_kg ?? 0) / 200}
        clear="bottom"
        moving={workout.live}
        nova={best?.is_pr}
        className="absolute inset-0 -z-10"
      />
      {workout.live && (
        <span className="absolute top-[5cqw] left-[5cqw]">
          <LiveBadge />
        </span>
      )}
      <span className="block p-[6cqw]">
        <span className="line-clamp-1 text-[max(0.8rem,4.500cqw)] font-medium">
          {best?.exercise.name ?? workout.title ?? t('workout.untitled')}
        </span>
        <span className="figure mt-[1cqw] block text-[21cqw]">
          <Load value={weight(best ? pick(best, unit) : volume(workout, unit), unit, locale)} />
        </span>
      </span>
    </Link>
  )
}
