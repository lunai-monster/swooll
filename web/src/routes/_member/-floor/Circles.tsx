import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useDeferredValue, useEffect, useEffectEvent, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import type { Soul } from '~/features/floor/crowd'
import { circlesQuery, talkQuery } from '~/features/floor/queries'
import { grow } from '~/features/floor/tree'
import { type Circle, heatOf, isUnread, spokenAt } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { ago } from '~/lib/format'
import type { Echo } from './useFloor'

const DEEPEST = 3

type Props = {
  circles: Circle[]
  souls: Soul[]
  echoes: Record<string, Echo>
  chosen: string | null
  onEnter: (circle: Circle) => void
  onNew: () => void
}

export function Circles({ circles, souls, echoes, chosen, onEnter, onNew }: Props) {
  const { t, locale } = useSession()
  const client = useQueryClient()
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  const { data: found = [] } = useQuery({ ...circlesQuery(wanted), placeholderData: keepPreviousData })
  const all = [...circles, ...found.filter(({ id }) => !circles.some((circle) => circle.id === id))]
  const shown = wanted ? found.map((circle) => ({ circle, depth: 0 })) : grow(all)
  const step = useEffectEvent((event: KeyboardEvent) => {
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || shown.length === 0) return
    event.preventDefault()
    const at = shown.findIndex(({ circle }) => circle.id === chosen)
    const next = event.key === 'ArrowDown' ? at + 1 : at < 0 ? -1 : at - 1
    const target = shown.at(next % shown.length)
    if (target) onEnter(target.circle)
  })
  useEffect(() => {
    document.addEventListener('keydown', step, { capture: true })
    return () => document.removeEventListener('keydown', step, { capture: true })
  }, [])
  return (
    <div className="glide-in flex min-h-0 flex-1 flex-col" style={{ ['--from' as string]: '-1.5rem' }}>
      <header className="grid gap-3 p-4 pb-3 md:px-2 md:pt-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="display text-2xl">{t('nav.floor')}</h2>
            <p className="mt-0.5 text-sm text-mute">{t('floor.now', { count: souls.length })}</p>
          </div>
          <button type="button" onClick={onNew} className="btn btn-main px-3.5">
            <Icon name="join" className="size-5" />
            {t('floor.open')}
          </button>
        </div>
        <input
          type="search"
          aria-label={t('floor.search')}
          placeholder={t('floor.search')}
          value={term}
          maxLength={80}
          onChange={(event) => setTerm(event.target.value)}
          className={`${INPUT} h-11`}
        />
      </header>
      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 [scrollbar-width:none] md:px-0">
        {shown.map(({ circle, depth }) => {
          const people = souls.filter(({ circle_id }) => circle_id === circle.id)
          const echo = echoes[circle.id]
          const speaker = echo && souls.find(({ user }) => user.id === echo.user_id)?.user.name.split(' ')[0]
          const here = circle.id === chosen
          const unread = !here && isUnread(circle)
          return (
            <li key={circle.id} className="relative" style={{ paddingLeft: `${Math.min(depth, DEEPEST) * 1.25}rem` }}>
              {depth > 0 && <i aria-hidden="true" className="absolute -top-1 h-7 w-3 -translate-x-2 rounded-bl-lg border-b-2 border-l-2 border-line" />}
              <button
                type="button"
                aria-current={here || undefined}
                onClick={() => onEnter(circle)}
                onPointerEnter={() => void client.query({ ...talkQuery(circle.id), staleTime: 'static' }).catch(() => {})}
                className="press relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-soft aria-[current]:bg-volt aria-[current]:text-white"
              >
                {unread && <i className="pop absolute top-1/2 -left-0.5 h-6 w-1 -translate-y-1/2 rounded-full bg-white" />}
                <i aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${here ? 'bg-white' : heatOf(circle) > 0 ? 'beat bg-glow' : 'bg-line'}`} />
                <span className="min-w-0 flex-1 leading-snug">
                  <span className={`block truncate ${unread || here ? 'font-semibold' : 'font-medium text-ink/85'}`}>{circle.title}</span>
                  <span key={echo?.remark_id} className={`block truncate text-sm ${echo ? 'drop' : ''} ${here ? 'text-white/80' : echo ? 'text-glow' : 'text-mute'}`}>
                    {echo
                      ? `${speaker ? `${speaker}: ` : ''}${plain(echo.body) || t('chat.media')}`
                      : `${t('floor.remarks', { count: circle.remarks_count })} · ${ago(spokenAt(circle), locale)}`}
                  </span>
                </span>
                {unread && <span className="sr-only">{t('floor.unread')}</span>}
                <span className="flex shrink-0 -space-x-2" role={people.length > 0 ? 'img' : undefined} aria-label={people.length > 0 ? t('floor.people', { count: people.length }) : undefined}>
                  {people.slice(0, 3).map(({ user }) => (
                    <Avatar key={user.id} person={user} className={`pop size-6 text-[0.688rem] outline-2 ${here ? 'outline-volt' : 'outline-page max-md:outline-card'}`} />
                  ))}
                </span>
              </button>
            </li>
          )
        })}
        {shown.length === 0 && <li className="px-3 py-6 text-pretty text-mute">{wanted ? t('floor.missing') : t('floor.empty')}</li>}
      </ul>
    </div>
  )
}
