import { Link } from '@tanstack/react-router'
import { useSession } from '~/features/session/useSession'
import { Load } from '~/features/workouts/Load'
import { SetBars } from '~/features/workouts/SetBars'
import type { Workout, WorkoutSet } from '~/features/workouts/types'
import { weight } from '~/lib/format'
import { pick, volume } from '~/lib/weight'

export const NUMBER = 'figure block text-score'

export function Lift({ workout, className }: { workout: Workout; className: string }) {
  const { t, unit, locale } = useSession()
  const best = workout.sets.reduce<WorkoutSet | undefined>(
    (top, set) => (top && top.weight_kg >= set.weight_kg ? top : set),
    undefined,
  )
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
  const sets = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const lead = workout.live
    ? sets.at(-1)
    : sets.reduce<WorkoutSet | undefined>((top, set) => (top && top.weight_kg >= set.weight_kg ? top : set), undefined)
  const same = sets.filter((set) => set.exercise.id === lead?.exercise.id).slice(-4)
  if (same.length === 0) return null
  return (
    <SetBars sets={same} top={Math.max(...same.map((set) => pick(set, unit)))} unit={unit} className="h-24 md:h-[min(38dvh,24rem)]" />
  )
}
