import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import type { Soul } from '~/features/floor/crowd'
import { circlesQuery } from '~/features/floor/queries'
import { type Circle, heatOf, spokenAt } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { ago } from '~/lib/format'

type Props = { circles: Circle[]; souls: Soul[]; onEnter: (circle: Circle) => void; onNew: () => void }

export function Circles({ circles, souls, onEnter, onNew }: Props) {
  const { t, locale } = useSession()
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  const { data: found = [] } = useQuery({ ...circlesQuery(wanted), placeholderData: keepPreviousData })
  const live = circles.toSorted((a, b) => (a.activity_id < b.activity_id ? 1 : -1))
  const shown = wanted ? found : [...live, ...found.filter(({ id }) => !circles.some((circle) => circle.id === id))]
  return (
    <div className="glide-in flex min-h-0 flex-1 flex-col" style={{ ['--from' as string]: '-1.5rem' }}>
      <header className="grid gap-3 p-4 pb-3 md:p-5 md:pb-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="display text-2xl">{t('nav.floor')}</h2>
            <p className="mt-0.5 text-sm text-mute">{t('floor.now', { count: souls.length })}</p>
          </div>
          <button type="button" onClick={onNew} className="btn btn-main px-4">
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
      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 md:px-3">
        {shown.map((circle) => {
          const people = souls.filter(({ circle_id }) => circle_id === circle.id)
          return (
            <li key={circle.id}>
              <button type="button" onClick={() => onEnter(circle)} className="press flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left hover:bg-soft">
                <i aria-hidden="true" className={`size-3 shrink-0 rounded-full ${heatOf(circle) > 0 ? 'beat bg-glow' : 'bg-line'}`} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 leading-snug font-semibold [overflow-wrap:anywhere]">{circle.title}</span>
                  <span className="mt-0.5 block truncate text-sm text-mute">
                    {t('floor.remarks', { count: circle.remarks_count })} · {ago(spokenAt(circle), locale)}
                  </span>
                </span>
                <span className="flex shrink-0 -space-x-2" aria-label={people.length > 0 ? t('floor.people', { count: people.length }) : undefined}>
                  {people.slice(0, 3).map(({ user }) => (
                    <Avatar key={user.id} person={user} className="pop size-7 text-xs outline-2 outline-card" />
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
