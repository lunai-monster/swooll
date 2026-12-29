import { Link } from '@tanstack/react-router'
import { ago, number, weight } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Workout, WorkoutSet } from '~/lib/types'
import { pick, plateColor, platesPerSide, rack, type Unit, volume } from '~/lib/weight'
import { Barbell } from './Barbell'

export function LiveBadge() {
  const { t } = useSession()
  return (
    <span className="inline-flex items-center gap-2 rounded-sm bg-red px-2.5 py-1 text-sm font-bold text-white">
      <i className="beat size-2 rounded-full bg-white" />
      {t('workout.live')}
    </span>
  )
}

export function PrBadge() {
  const { t } = useSession()
  return <span className="rounded-sm bg-yellow px-2 py-0.5 text-sm font-extrabold text-ink">{t('workout.pr')}</span>
}

export function LoadedBar({ total, unit }: { total: number; unit: Unit }) {
  const { t, locale } = useSession()
  const plates = platesPerSide(total, unit)
  const label =
    total + 0.01 < rack(unit).bar
      ? t('workout.under')
      : plates.length === 0
        ? t('workout.barOnly')
        : t('workout.perSide', { plates: plates.map((plate) => number(plate, locale)).join(' + ') })
  return (
    <figure>
      <Barbell key={total} plates={plates} unit={unit} label={label} />
      <figcaption className="mt-2 text-center text-sm text-mute">{label}</figcaption>
    </figure>
  )
}

type Row = Pick<WorkoutSet, 'id' | 'weight_kg' | 'weight_lb' | 'reps' | 'rpe' | 'is_pr'>

export function SetRow({ set, order, top, unit }: { set: Row; order: number; top: number; unit: Unit }) {
  const { locale } = useSession()
  const load = pick(set, unit)
  const heaviest = platesPerSide(load, unit)[0]
  return (
    <li className="land grid grid-cols-[1.5rem_1fr_auto] items-center gap-4 py-3">
      <span className="tabular text-mute">{order}</span>
      <span className="h-2.5 rounded-full bg-edge/60">
        <i
          className="block h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${Math.max(4, top ? (load / top) * 100 : 0)}%`,
            background: heaviest ? plateColor(heaviest, unit) : 'var(--color-steel)',
          }}
        />
      </span>
      <span className="tabular flex items-center gap-3 text-lg font-bold">
        {set.is_pr && <PrBadge />}
        {weight(load, unit, locale)} × {set.reps}
      </span>
    </li>
  )
}

export function WorkoutCard({ workout }: { workout: Workout }) {
  const { t, locale, unit } = useSession()
  const best = workout.sets.reduce((max, set) => Math.max(max, pick(set, unit)), 0)
  const names = [...new Set(workout.sets.map((set) => set.exercise.name))]
  return (
    <Link
      to="/w/$id"
      params={{ id: workout.id }}
      className="block rounded-lg bg-floor p-5 transition-colors hover:bg-rack sm:p-6"
    >
      <span className="flex items-center justify-between gap-4">
        <span className="text-xl font-bold">{workout.title ?? t('workout.untitled')}</span>
        {workout.live ? (
          <LiveBadge />
        ) : (
          <time dateTime={workout.started_at} className="text-sm text-mute" suppressHydrationWarning>
            {ago(workout.started_at, locale)}
          </time>
        )}
      </span>
      {names.length > 0 && <span className="mt-1 block text-mute">{names.join(', ')}</span>}
      <span className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
        <Figure value={weight(volume(workout, unit), unit, locale)} label={t('workout.lifted')} />
        <Figure value={String(workout.sets_count)} label={t('workout.sets')} />
        {best > 0 && <Figure value={weight(best, unit, locale)} label={t('workout.top')} />}
      </span>
    </Link>
  )
}

export function Figure({ value, label, big = false }: { value: string; label: string; big?: boolean }) {
  return (
    <span className="flex flex-col">
      <span className={`display tabular ${big ? 'text-4xl sm:text-5xl' : 'text-2xl'}`} suppressHydrationWarning>
        {value}
      </span>
      <span className="text-sm text-mute">{label}</span>
    </span>
  )
}
