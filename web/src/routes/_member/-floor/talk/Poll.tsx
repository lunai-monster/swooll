import { Icon } from '~/components/Icon'
import { sharesOf } from '~/features/floor/polls'
import type { Poll as Ballot, Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import type { Deeds } from './useTalk'

export function Poll({ remark, poll, vote }: { remark: Remark; poll: Ballot; vote: Deeds['vote'] }) {
  const { t } = useSession()
  const { total, shares } = sharesOf(poll)
  const top = Math.max(...poll.counts)
  return (
    <div className="mt-2 mb-1 max-w-md">
      <ul className="grid gap-1.5">
        {poll.choices.map((choice, index) => {
          const mine = poll.mine === index
          const share = Math.round(shares[index]! * 100)
          return (
            <li key={choice}>
              <button
                type="button"
                aria-pressed={mine}
                onClick={() => vote(remark, poll, mine ? null : index)}
                className="press relative isolate flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-xl bg-soft px-3.5 py-2 text-left font-medium hover:bg-line/70"
              >
                <i
                  aria-hidden="true"
                  className={`absolute inset-0 -z-10 origin-left transition-transform duration-700 ease-(--ease-snap) ${mine ? 'bg-volt' : 'bg-volt/35'}`}
                  style={{ transform: `scaleX(${shares[index]})` }}
                />
                <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${mine ? 'border-white bg-white text-volt' : 'border-mute'}`}>
                  {mine && <Icon name="check" className="pop size-3.5" />}
                </span>
                <span className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${total > 0 && poll.counts[index] === top ? 'font-semibold' : ''}`}>{choice}</span>
                <span key={share} className="tick-up text-sm font-semibold tabular-nums">
                  {share}%
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-1.5 text-sm text-mute">{t('floor.votes', { count: total })}</p>
    </div>
  )
}
