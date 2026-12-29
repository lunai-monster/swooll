import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { Icon } from '~/components/Icon'
import { Typing } from '~/components/Typing'
import type { Soul } from '~/features/floor/crowd'
import type { Circle, Remark as Said } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { useFollow } from '~/lib/useFollow'
import { Composer } from './Composer'
import { Draft } from './Draft'
import { Finder } from './Finder'
import { Header } from './Header'
import { Intro } from './Intro'
import { Remark } from './Remark'
import { rowsOf } from './rows'
import { useTalk } from './useTalk'

const EARLY = 400
const LINGER = 4000

type Props = {
  id: string
  title: string
  souls: Soul[]
  circles: Circle[]
  thoughts: Record<string, number>
  onThink: (size: number) => void
  rooted?: boolean
  target?: string
  onTarget: () => void
  shelf?: { count: number; open: () => void }
  onBack: () => void
  onBranch: (remark: Said) => void
}

export function Talk({ id, title, souls, circles, thoughts, onThink, rooted = false, target, onTarget, shelf, onBack, onBranch }: Props) {
  const { t, account } = useSession()
  const talk = useTalk(id, onBack, onBranch)
  const { circle, remarks, drafts, since, loaded, deeds, stray, forgive } = talk
  const [finding, setFinding] = useState(false)
  const arrive = useEffectEvent((id: string) => {
    void deeds.goTo(id)
    onTarget()
  })
  useEffect(() => {
    if (loaded && target) arrive(target)
  }, [loaded, target])
  useEffect(() => {
    if (!stray) return
    const timer = setTimeout(forgive, LINGER)
    return () => clearTimeout(timer)
  }, [stray])
  const me = account?.id
  const last = remarks.at(-1)
  const { list, away, missed, jump } = useFollow<HTMLDivElement>({
    first: remarks[0]?.id,
    last: drafts.at(-1)?.key ?? last?.client_id ?? last?.id,
    mine: drafts.length > 0 || last?.user.id === me,
  })
  const rows = useMemo(() => rowsOf(remarks, since, me), [remarks, since, me])
  const present = souls.filter(({ circle_id }) => circle_id === id)
  const typing = present.filter(({ user }) => user.id !== me && thoughts[user.id]).map(({ user }) => user.name)
  const closable = circle?.user?.id === me && !talk.older && remarks.every(({ user }) => user.id === me)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header circle={circle} present={present} thoughts={thoughts} onBack={rooted ? null : onBack} shelf={shelf ?? null} onFind={() => setFinding(!finding)} onClose={closable ? () => talk.close.run() : null} />
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={list}
          onScroll={(event) => event.currentTarget.scrollTop < EARLY && void talk.loadOlder()}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain [overflow-anchor:none]"
        >
          <div className="flex min-h-full flex-col justify-end px-1 pb-2 md:px-3">
            {circle && !talk.older && <Intro circle={circle} empty={remarks.length + drafts.length === 0} />}
            {talk.lost && <p className="m-auto max-w-[24ch] text-center text-mute">{t('floor.gone')}</p>}
            {!talk.loaded && !talk.lost && (
              <div aria-hidden="true" className="beat grid gap-6 p-3">
                {[60, 85, 45, 70].map((width) => (
                  <span key={width} className="grid grid-cols-[2.5rem_1fr] items-center gap-3.5">
                    <i className="size-10 rounded-full bg-soft" />
                    <i className="h-5 rounded-lg bg-soft" style={{ width: `${width}%` }} />
                  </span>
                ))}
              </div>
            )}
            <ol aria-live="polite">
              {rows.map((row) => (
                <Remark
                  key={row.remark.client_id ?? row.remark.id}
                  {...row}
                  editing={talk.editing === row.remark.id}
                  branch={circles.find(({ origin }) => origin?.id === row.remark.id)}
                  deeds={talk.deeds}
                />
              ))}
              {drafts.map((draft) => (
                <Draft key={draft.key} draft={draft} onRetry={() => talk.retry(draft)} />
              ))}
            </ol>
          </div>
        </div>
        {finding && (
          <Finder
            id={id}
            onClose={() => setFinding(false)}
            onPick={(remark) => {
              setFinding(false)
              void deeds.goTo(remark)
            }}
          />
        )}
        {stray && (
          <p role="status" className="drop absolute top-3 left-1/2 z-10 w-max max-w-[90%] -translate-x-1/2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-page shadow-xl">
            {t('floor.stray')}
          </p>
        )}
        {away && (
          <button type="button" onClick={() => jump()} className="btn btn-main pop absolute right-4 bottom-3 min-h-10 rounded-full px-4 shadow-xl">
            {missed > 0 && t('floor.missed', { count: missed })}
            <Icon name="down" className="size-5" />
            {missed === 0 && <span className="sr-only">{t('floor.latest')}</span>}
          </button>
        )}
      </div>
      <Typing names={typing} className="px-5 md:px-7" />
      <Composer
        id={id}
        title={title}
        replying={talk.replying}
        onReply={talk.setReplying}
        onSend={talk.say}
        onThink={onThink}
        onEditLast={() => talk.setEditing(remarks.findLast(({ user, poll }) => user.id === me && !poll)?.id ?? null)}
      />
    </div>
  )
}
