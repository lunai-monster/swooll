import { useQuery } from '@tanstack/react-query'
import { Icon } from '~/components/Icon'
import { shareableQuery } from '~/features/floor/queries'
import { useSession } from '~/features/session/useSession'
import type { Workout } from '~/features/workouts/types'
import { ago, weight } from '~/lib/format'
import { volume } from '~/lib/weight'

type Props = { chosen: Workout | null; picking: boolean; onPick: (workout: Workout) => void; onCancel: () => void }

function Line({ workout }: { workout: Workout }) {
  const { t, locale, unit } = useSession()
  return (
    <>
      <span className="min-w-0 flex-1 truncate font-semibold">{workout.title ?? t('workout.untitled')}</span>
      <span className="shrink-0 text-sm text-mute">
        {weight(Math.round(volume(workout, unit)), unit, locale)} · {ago(workout.started_at, locale)}
      </span>
    </>
  )
}

export function WorkoutPicker({ chosen, picking, onPick, onCancel }: Props) {
  const { t, account } = useSession()
  const { data = [], isPending } = useQuery({ ...shareableQuery(account?.username ?? ''), enabled: picking && account !== null })
  if (!chosen && !picking) return null
  return (
    <section aria-label={t('floor.workout')} className="drop px-3 pt-1 pb-2">
      <header className="flex items-center gap-2 text-sm font-semibold text-glow">
        <Icon name="timer" className="size-4.5" />
        <h3 className="shrink-0">{t('floor.workout')}</h3>
        <span className="flex-1" />
        <button type="button" onClick={onCancel} aria-label={t('floor.unshare')} className="press -mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-mute hover:bg-line hover:text-ink">
          <Icon name="close" className="size-4" />
        </button>
      </header>
      {chosen ? (
        <p className="flex min-h-9 items-center gap-3">
          <Line workout={chosen} />
        </p>
      ) : (
        <ul className="-mx-2 max-h-52 overflow-y-auto overscroll-contain">
          {data.map((workout) => (
            <li key={workout.id}>
              <button type="button" onClick={() => onPick(workout)} className="press flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-line">
                <Line workout={workout} />
              </button>
            </li>
          ))}
          {!isPending && data.length === 0 && <li className="px-2 py-2 text-pretty text-mute">{t('floor.noWorkouts')}</li>}
        </ul>
      )}
    </section>
  )
}
