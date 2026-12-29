import { Link } from '@tanstack/react-router'
import { number, weight } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Workout, WorkoutSet } from '~/lib/types'
import { pick, platesPerSide, rack, type Unit, volume } from '~/lib/weight'
import { Dither } from './Dither'

export function LiveBadge() {
  const { t } = useSession()
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-glow px-2.5 py-1 text-sm font-bold whitespace-nowrap text-page">
      <i className="beat size-2 rounded-full bg-page" />
      {t('workout.live')}
    </span>
  )
}

export function PrBadge() {
  const { t } = useSession()
  return (
    <span className="rounded-md bg-glow px-2 py-0.5 text-xs font-bold text-page">{t('workout.pr')}</span>
  )
}

export function Loadout({ total, unit }: { total: number; unit: Unit }) {
  const { t, locale } = useSession()
  const plates = platesPerSide(total, unit).map((plate) => number(plate, locale)).join(' + ')
  const text =
    total + 0.01 < rack(unit).bar ? t('workout.under') : plates ? t('workout.perSide', { plates }) : t('workout.barOnly')
  return <p>{text}</p>
}

type Row = Pick<WorkoutSet, 'id' | 'weight_kg' | 'weight_lb' | 'reps' | 'rpe' | 'is_pr'>

export function SetRow({ set, order, top, unit }: { set: Row; order: number; top: number; unit: Unit }) {
  const { locale } = useSession()
  const load = pick(set, unit)
  return (
    <li className="land grid grid-cols-[2rem_1fr_auto] items-center gap-3.5 py-2">
      <span className="grid size-8 place-items-center rounded-lg bg-soft text-sm font-semibold">{order}</span>
      <span className="h-1.5 rounded-full bg-soft">
        <i
          className={`block h-full rounded-full transition-[width] duration-500 ${set.is_pr ? 'bg-glow' : 'bg-volt'}`}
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

export function WorkoutTile({ workout, className = 'aspect-square' }: { workout: Workout; className?: string }) {
  const { t, locale, unit } = useSession()
  const best = workout.sets.reduce<WorkoutSet | undefined>(
    (top, set) => (top && top.weight_kg >= set.weight_kg ? top : set),
    undefined,
  )
  return (
    <Link to="/w/$id" params={{ id: workout.id }} className={`@container relative isolate flex flex-col justify-end ${className}`}>
      <Dither seed={workout.id} level={(best?.weight_kg ?? 0) / 200} moving={workout.live} className="absolute inset-0 -z-10" />
      <span className="absolute top-[4cqw] left-[4cqw]">{workout.live && <LiveBadge />}</span>
      <span className="block p-[5cqw]">
        <span className="line-clamp-1 text-[max(0.75rem,4.200cqw)] font-semibold">
          {best?.exercise.name ?? workout.title ?? t('workout.untitled')}
        </span>
        <span className="display block text-[17cqw] whitespace-nowrap">
          {best ? weight(pick(best, unit), unit, locale) : weight(volume(workout, unit), unit, locale)}
        </span>
        <span className="mt-[2cqw] block truncate text-[4cqw] text-mute @max-[16rem]:hidden">
          {weight(volume(workout, unit), unit, locale)} · {workout.sets_count} {t('workout.sets').toLowerCase()}
        </span>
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
      <span className="text-sm text-mute">{label}</span>
    </span>
  )
}
