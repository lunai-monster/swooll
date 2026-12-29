import { Link } from '@tanstack/react-router'
import { ago, number, weight } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Workout, WorkoutSet } from '~/lib/types'
import { pick, platesPerSide, rack, type Unit, volume } from '~/lib/weight'

export function LiveBadge() {
  const { t } = useSession()
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-mint px-2.5 py-1 text-sm font-bold whitespace-nowrap text-ink">
      <i className="beat size-2 rounded-full bg-ink" />
      {t('workout.live')}
    </span>
  )
}

export function PrBadge() {
  const { t } = useSession()
  return (
    <span className="rounded-md bg-mint px-2 py-0.5 text-sm font-bold text-ink">{t('workout.pr')}</span>
  )
}

export function Loadout({ total, unit }: { total: number; unit: Unit }) {
  const { t, locale } = useSession()
  const plates = platesPerSide(total, unit).map((plate) => number(plate, locale)).join(' + ')
  const text =
    total + 0.01 < rack(unit).bar ? t('workout.under') : plates ? t('workout.perSide', { plates }) : t('workout.barOnly')
  return <p className="opacity-80">{text}</p>
}

type Row = Pick<WorkoutSet, 'id' | 'weight_kg' | 'weight_lb' | 'reps' | 'rpe' | 'is_pr'>

export function Dots({ sets, unit, className = 'h-36' }: { sets: Row[]; unit: Unit; className?: string }) {
  const { locale } = useSession()
  const shown = sets.slice(-6)
  const top = Math.max(...shown.map((set) => pick(set, unit)), 1)
  return (
    <div className="flex gap-4" aria-hidden="true">
      {shown.map((set, index) => {
        const filled = Math.max(1, Math.round((pick(set, unit) / top) * 9))
        const color = index === shown.length - 1 ? 'bg-mint' : 'bg-ink'
        return (
          <div key={set.id} className="min-w-0 flex-1">
            <div className={`${className} grid grid-flow-col grid-cols-4 grid-rows-9 gap-1`}>
              {Array.from({ length: 36 }, (_, dot) => (
                <i key={dot} className={`rounded-[3px] ${dot % 9 >= 9 - filled ? color : 'bg-soft'}`} />
              ))}
            </div>
            <p className="mt-2 truncate text-sm text-mute">{number(pick(set, unit), locale)}</p>
          </div>
        )
      })}
    </div>
  )
}

export function SetRow({ set, order, top, unit }: { set: Row; order: number; top: number; unit: Unit }) {
  const { locale } = useSession()
  const load = pick(set, unit)
  return (
    <li className="land grid grid-cols-[2rem_1fr_auto] items-center gap-3.5 py-2">
      <span className="grid size-8 place-items-center rounded-lg bg-soft text-sm font-semibold">{order}</span>
      <span className="h-2 rounded-full bg-soft">
        <i
          className={`block h-full rounded-full transition-[width] duration-500 ${set.is_pr ? 'bg-mint' : 'bg-ink'}`}
          style={{ width: `${Math.max(4, top ? (load / top) * 100 : 0)}%` }}
        />
      </span>
      <span className="flex items-center gap-2.5 font-semibold">
        {set.is_pr && <PrBadge />}
        {weight(load, unit, locale)} × {set.reps}
      </span>
    </li>
  )
}

export function WorkoutCard({ workout, inside = false }: { workout: Workout; inside?: boolean }) {
  const { t, locale, unit } = useSession()
  const best = workout.sets.reduce((max, set) => Math.max(max, pick(set, unit)), 0)
  const names = [...new Set(workout.sets.map((set) => set.exercise.name))]
  return (
    <Link
      to="/w/$id"
      params={{ id: workout.id }}
      className={`block p-5 transition-shadow hover:shadow-[0_0_0_2px_var(--color-mint)] ${inside ? 'rounded-xl bg-soft' : 'card'}`}
    >
      <span className="flex items-center justify-between gap-4">
        <span className="text-lg font-semibold tracking-tight">{workout.title ?? t('workout.untitled')}</span>
        {workout.live ? (
          <LiveBadge />
        ) : (
          <time dateTime={workout.started_at} className="text-sm text-mute" suppressHydrationWarning>
            {ago(workout.started_at, locale)}
          </time>
        )}
      </span>
      {names.length > 0 && <span className="mt-0.5 block text-mute">{names.join(', ')}</span>}
      <span className="mt-5 flex flex-wrap gap-x-9 gap-y-3">
        <Figure value={weight(volume(workout, unit), unit, locale)} label={t('workout.lifted')} />
        <Figure value={String(workout.sets_count)} label={t('workout.sets')} />
        {best > 0 && <Figure value={weight(best, unit, locale)} label={t('workout.top')} />}
      </span>
    </Link>
  )
}

export function Figure({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="display text-[1.7rem] whitespace-nowrap" suppressHydrationWarning>
        {value}
      </span>{' '}
      <span className="text-sm opacity-75">{label}</span>
    </span>
  )
}
