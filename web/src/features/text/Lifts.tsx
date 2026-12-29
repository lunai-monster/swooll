import type { ReactNode } from 'react'
import { useSession } from '~/features/session/useSession'
import { number } from '~/lib/format'
import { kilos, type Lift, loadIn, type Rung } from './parse'

function useLoad() {
  const { unit, locale } = useSession()
  return (lift: Lift) => ({ load: number(loadIn(lift, unit), locale), unit })
}

const effort = ({ sets, reps }: Lift) => (sets ? `${sets} × ${reps}` : `× ${reps}`)

export function LiftWord({ lift }: { lift: Lift }) {
  const { load, unit } = useLoad()(lift)
  return (
    <span title={lift.source} className="rounded-md bg-current/12 box-decoration-clone px-[0.35em] py-[0.08em] font-semibold whitespace-nowrap tabular-nums">
      {load} {unit} {effort(lift)}
    </span>
  )
}

export function Ladder({ rungs, label }: { rungs: Rung[]; label: (rung: Rung) => ReactNode }) {
  const read = useLoad()
  const top = Math.max(...rungs.map(({ lift }) => kilos(lift)))
  return (
    <ul className="grid gap-[0.875em] text-[max(1rem,0.72em)]">
      {rungs.map((rung, index) => {
        const { load, unit } = read(rung.lift)
        return (
          <li key={index} title={rung.lift.source} className="grid gap-1.5" style={{ ['--i' as string]: index }}>
            <span className="flex items-end justify-between gap-4">
              <span className="min-w-0 pb-0.5 leading-snug font-medium [overflow-wrap:anywhere]">{label(rung)}</span>
              <span className="shrink-0">
                <span className="figure text-[1.9em]">{load}</span> <span className="font-medium opacity-70">{unit}</span>{' '}
                <span className="ml-1 font-semibold tabular-nums">{effort(rung.lift)}</span>
              </span>
            </span>
            <span className="h-[max(0.375rem,0.2em)] bg-current/12">
              <span className="rung block h-full origin-left bg-current" style={{ width: `${(kilos(rung.lift) / top) * 100}%` }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}
