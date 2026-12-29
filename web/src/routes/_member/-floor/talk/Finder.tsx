import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import { foundQuery } from '~/features/floor/queries'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { ago } from '~/lib/format'

export function Finder({ id, onPick, onClose }: { id: string; onPick: (remark: string) => void; onClose: () => void }) {
  const { t, locale } = useSession()
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  const { data = [], isFetching, isError } = useQuery({ ...foundQuery(id, wanted), enabled: wanted !== '', placeholderData: keepPreviousData })
  const shown = wanted === '' ? [] : data
  return (
    <section
      aria-label={t('floor.find')}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className="drop absolute inset-0 z-20 flex flex-col bg-card"
    >
      <div className="flex items-center gap-2 border-b border-line px-3 md:px-6">
        <input
          type="search"
          autoFocus
          aria-label={t('floor.find')}
          placeholder={t('floor.find')}
          value={term}
          maxLength={80}
          onChange={(event) => setTerm(event.target.value)}
          className="h-14 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-mute [&::-webkit-search-cancel-button]:hidden"
        />
        <button type="button" onClick={onClose} aria-label={t('floor.unfind')} className="press grid size-11 place-items-center rounded-xl text-mute hover:bg-soft hover:text-ink">
          <Icon name="close" className="size-5" />
        </button>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 md:px-3">
        {shown.map((remark) => (
          <li key={remark.id}>
            <button
              type="button"
              onClick={() => onPick(remark.id)}
              className="press grid w-full grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3.5 rounded-xl px-3 py-2.5 text-left hover:bg-soft"
            >
              <Avatar person={remark.user} className="size-10 text-base" />
              <span className="min-w-0">
                <span className="flex items-baseline gap-2">
                  <b className="truncate font-semibold">{remark.user.name}</b>
                  <span className="shrink-0 text-xs text-mute">{ago(remark.created_at, locale)}</span>
                </span>
                <span className="line-clamp-3 [overflow-wrap:anywhere] text-ink/90">{plain(remark.body ?? '')}</span>
              </span>
            </button>
          </li>
        ))}
        {wanted !== '' && !isFetching && shown.length === 0 && <li className="px-3 py-4 text-mute">{isError ? t('floor.findFailed') : t('floor.unfound')}</li>}
      </ul>
    </section>
  )
}
