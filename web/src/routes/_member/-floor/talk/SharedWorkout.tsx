import { Link } from '@tanstack/react-router'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { LiveBadge } from '~/features/workouts/Badges'
import { Load } from '~/features/workouts/Load'
import { heaviestSet } from '~/features/workouts/sets'
import type { Workout } from '~/features/workouts/types'
import { weight } from '~/lib/format'
import { pick, volume } from '~/lib/weight'

export function SharedWorkout({ workout }: { workout: Workout }) {
  const { t, locale, unit } = useSession()
  const best = heaviestSet(workout.sets)
  const total = weight(Math.round(volume(workout, unit)), unit, locale)
  return (
    <Link to="/w/$id" params={{ id: workout.id }} className="press mt-1.5 mb-1 flex min-h-36 max-w-md overflow-hidden rounded-2xl bg-soft hover:bg-line/70">
      <span className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className="max-w-full truncate font-semibold">{workout.title ?? t('workout.untitled')}</span>
          {workout.live && <LiveBadge />}
        </span>
        <span>
          <span className="figure block text-5xl">
            <Load value={best ? weight(pick(best, unit), unit, locale) : total} />
          </span>
          <span className="mt-1.5 block truncate text-sm text-mute">{best ? `${best.exercise.name} · ${total}` : null}</span>
        </span>
      </span>
      <span className="relative w-22 shrink-0 sm:w-40">
        <Dither kind="vortex" seed={workout.id} level={(best?.weight_kg ?? 0) / 200} at={[0.5, 0.5]} nova={best?.is_pr} className="absolute inset-0" />
      </span>
    </Link>
  )
}
