import { Link } from '@tanstack/react-router'
import { number, weight } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Workout, WorkoutSet } from '~/lib/types'
import { pick, platesPerSide, rack, type Unit, volume } from '~/lib/weight'
import { Dither } from './Dither'

export function LiveBadge() {
  const { t } = useSession()
  return (
    <span className="inline-flex items-center gap-2 rounded-md bg-white px-2.5 py-1 text-sm font-semibold whitespace-nowrap text-page">
      <i className="beat size-2 rounded-full bg-page" />
      {t('workout.live')}
    </span>
  )
}

export function PrBadge() {
  const { t } = useSession()
  return (
    <span className="rounded-md bg-nova px-2 py-0.5 text-xs font-bold text-page">{t('workout.pr')}</span>
  )
}

export function Loadout({ total, unit }: { total: number; unit: Unit }) {
  const { t, locale } = useSession()
  const plates = platesPerSide(total, unit).map((plate) => number(plate, locale)).join(' + ')
  const text =
    total + 0.01 < rack(unit).bar ? t('workout.under') : plates ? t('workout.perSide', { plates }) : t('workout.barOnly')
  return <p>{text}</p>
}

export function Load({ value }: { value: string }) {
  const [, amount = value, unit = ''] = value.match(/^(.*\d)(\s\D+)$/) ?? []
  return (
    <>
      {amount}
      {unit && <span className="ml-[0.04em] text-[0.42em] font-medium tracking-[-0.01em] opacity-75">{unit}</span>}
    </>
  )
}

export type Row = Pick<WorkoutSet, 'id' | 'weight_kg' | 'weight_lb' | 'reps' | 'rpe' | 'is_pr'>

export function SetBars({ sets, top, unit, className = 'h-44', flush = false }: { sets: Row[]; top: number; unit: Unit; className?: string; flush?: boolean }) {
  const { locale } = useSession()
  return (
    <ol className={`flex items-end ${flush ? 'gap-0.5' : 'gap-1.5'}`}>
      {sets.map((set, index) => {
        const load = pick(set, unit)
        const color = set.is_pr ? 'bg-nova text-page' : 'bg-volt text-white'
        return (
          <li key={set.id} className="flex min-w-14 flex-1 md:min-w-18 flex-col">
            <div className={`${className} flex items-end`}>
              <div
                className={`grow flex min-h-16 w-full flex-col justify-between transition-[height] duration-500 ${flush ? 'p-3 md:px-6 md:py-4' : 'rounded-md p-2 md:p-2.5'} ${color}`}
                style={{ height: `${top ? (load / top) * 100 : 0}%`, animationDelay: `${index * 60}ms` }}
              >
                <span className="text-sm font-semibold whitespace-nowrap">{weight(load, unit, locale)}</span>{' '}
                <span className="text-sm">× {set.reps}</span>
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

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

export function Figure({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="figure text-3xl" suppressHydrationWarning>
        <Load value={value} />
      </span>{' '}
      <span className="text-sm opacity-80">{label}</span>
    </span>
  )
}
