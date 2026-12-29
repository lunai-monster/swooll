import { useSession } from '~/features/session/useSession'
import { weight } from '~/lib/format'
import { pick, type Unit } from '~/lib/weight'
import type { WorkoutSet } from './types'

export type Row = Pick<WorkoutSet, 'id' | 'weight_kg' | 'weight_lb' | 'reps' | 'rpe' | 'is_pr'>

const VARIANTS = {
  spaced: { list: 'gap-1.5', bar: 'rounded-md p-2 md:p-2.5' },
  flush: { list: 'gap-0.5', bar: 'p-3 md:px-6 md:py-4' },
}

type Props = { sets: Row[]; top: number; unit: Unit; className?: string; variant?: keyof typeof VARIANTS }

export function SetBars({ sets, top, unit, className = 'h-44', variant = 'spaced' }: Props) {
  const { locale } = useSession()
  return (
    <ol className={`flex items-end ${VARIANTS[variant].list}`}>
      {sets.map((set, index) => {
        const load = pick(set, unit)
        const color = set.is_pr ? 'bg-nova text-page' : 'bg-volt text-white'
        return (
          <li key={set.id} className="flex min-w-14 flex-1 md:min-w-18 flex-col">
            <div className={`${className} flex items-end`}>
              <div
                className={`grow flex min-h-16 w-full flex-col justify-between transition-[height] duration-500 ${VARIANTS[variant].bar} ${color}`}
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
