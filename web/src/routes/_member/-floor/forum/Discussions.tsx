import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import { Icon } from '~/components/Icon'
import { More } from '~/components/LoadMore'
import type { Soul } from '~/features/floor/crowd'
import { circlesQuery, forumQuery, pinnedQuery } from '~/features/floor/queries'
import type { Topic } from '~/features/floor/topics'
import type { Circle } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import type { Echo } from '../useFloor'
import { Discussion } from './Discussion'

const SEARCHABLE = 6

type Props = {
  circles: Circle[]
  souls: Soul[]
  echoes: Record<string, Echo>
  chosen: string | null
  topic: Topic
  onEnter: (circle: Circle) => void
  onNew: () => void
}

export function Discussions({ circles, souls, echoes, chosen, topic, onEnter, onNew }: Props) {
  const { t } = useSession()
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  const forum = useInfiniteQuery(forumQuery(topic))
  const { data: pinned = [] } = useQuery(pinnedQuery)
  const { data: found = [] } = useQuery({ ...circlesQuery(wanted), enabled: wanted !== '', placeholderData: keepPreviousData })
  const live = new Map(circles.map((circle) => [circle.id, circle]))
  const known = new Map([...(forum.data ?? []), ...pinned, ...circles].map((circle) => [circle.id, circle]))
  const all = [...known.values()].filter((circle) => !circle.home && circle.topic === topic)
  const shown = (wanted ? found.filter((circle) => circle.topic === topic).map((circle) => live.get(circle.id) ?? circle) : all).sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || (a.activity_id < b.activity_id ? 1 : -1),
  )

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between gap-3 pr-1 pl-3">
        <h2 className="text-lg font-semibold tracking-[-0.015em]">{t('floor.discussions')}</h2>
        <button type="button" onClick={onNew} aria-label={t('floor.discuss')} title={t('floor.discuss')} className="press grid size-11 place-items-center rounded-xl text-glow hover:bg-soft">
          <Icon name="join" />
        </button>
      </header>
      {(wanted !== '' || term !== '' || all.length >= SEARCHABLE) && (
        <input
          type="search"
          aria-label={t('floor.searchForum')}
          placeholder={t('floor.searchForum')}
          value={term}
          maxLength={80}
          onChange={(event) => setTerm(event.target.value)}
          className="mx-3 mb-2 h-10 border-b border-line bg-transparent outline-none placeholder:text-mute focus:border-glow"
        />
      )}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none]">
        <ul aria-label={t('floor.discussions')}>
          {shown.map((circle) => (
            <Discussion
              key={circle.id}
              circle={circle}
              here={circle.id === chosen}
              people={souls.filter(({ circle_id }) => circle_id === circle.id)}
              echo={echoes[circle.id]}
              onEnter={() => onEnter(circle)}
            />
          ))}
        </ul>
        {shown.length === 0 && !forum.isPending && <p className="px-3 py-2 text-pretty text-mute">{wanted ? t('floor.missing') : t('floor.quiet')}</p>}
        {!wanted && <More query={forum} />}
      </div>
    </section>
  )
}
