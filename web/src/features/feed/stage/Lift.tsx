import { Link } from '@tanstack/react-router'
import { useSession } from '~/features/session/useSession'
import { Load } from '~/features/workouts/Load'
import { SetBars } from '~/features/workouts/SetBars'
import { heaviestSet, inOrder, ofExercise } from '~/features/workouts/sets'
import type { Workout } from '~/features/workouts/types'
import { weight } from '~/lib/format'
import { pick, volume } from '~/lib/weight'

export const NUMBER = 'figure block text-score'

export function Lift({ workout, className }: { workout: Workout; className: string }) {
  const { t, unit, locale } = useSession()
  const best = heaviestSet(workout.sets)
  return (
    <Link to="/w/$id" params={{ id: workout.id }} className="block">
      <span className="block text-xl font-medium">{best?.exercise.name ?? workout.title ?? t('workout.untitled')}</span>
      <span className={className}>
        <Load value={weight(best ? pick(best, unit) : volume(workout, unit), unit, locale)} />
      </span>
    </Link>
  )
}

export function Bars({ workout }: { workout: Workout }) {
  const { unit } = useSession()
  const sets = inOrder(workout.sets)
  const lead = workout.live
    ? sets.at(-1)
    : heaviestSet(sets)
  const same = ofExercise(sets, lead).slice(-4)
  if (same.length === 0) return null
  return (
    <SetBars sets={same} top={Math.max(...same.map((set) => pick(set, unit)))} unit={unit} className="h-24 md:h-[min(38dvh,24rem)]" />
  )
}
