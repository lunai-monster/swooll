import { type ReactNode, useId, useMemo, useRef } from 'react'
import { Avatar } from '~/components/Avatar'
import { Ladder } from '../Lifts'
import { readBlocks, spansText } from '../parse'
import { apply, continueList } from './edits'
import { Mirror } from './Mirror'
import { selection, shortcut, Tools } from './Tools'
import { useMention } from './useMention'

type Props = { label: string; value: string; onChange: (value: string) => void; rows: number; limit: number; open: boolean; className: string; extra?: ReactNode; footer?: ReactNode }

const SAME = 'col-start-1 row-start-1 min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] [text-wrap:wrap]'

export function Editor({ label, value, onChange, rows, limit, open, className, extra, footer }: Props) {
  const id = useId()
  const box = useRef<HTMLTextAreaElement>(null)
  const mirror = useRef<HTMLDivElement>(null)
  const mention = useMention({ box, mirror })
  const rungs = useMemo(() => readBlocks(value).flatMap((block) => (block.kind === 'ladder' ? block.rungs : [])), [value])
  const { people, active, search } = mention
  return (
    <div className={`grid min-w-0 grid-cols-[minmax(0,1fr)] gap-x-3 gap-y-2 ${open ? '' : 'items-center xl:grid-cols-[minmax(0,1fr)_auto]'}`}>
      <div className="relative grid">
        <div ref={mirror} aria-hidden="true" className={`${SAME} ${className} pointer-events-none max-h-72 overflow-hidden`}>
          <Mirror text={value} />
          {'\u200b'}
        </div>
        <textarea
          ref={box}
          aria-label={label}
          placeholder={label}
          aria-autocomplete="list"
          aria-controls={people.length > 0 ? id : undefined}
          aria-activedescendant={people.length > 0 ? `${id}-${active}` : undefined}
          maxLength={limit}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onSelect={mention.look}
          onBlur={mention.close}
          onScroll={(event) => mirror.current?.scrollTo(0, event.currentTarget.scrollTop)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || mention.onKeyDown(event)) return
            const area = event.currentTarget
            const command = event.ctrlKey || event.metaKey
            if (command && !event.shiftKey && !event.altKey && shortcut(area, event.key)) event.preventDefault()
            if (event.key !== 'Enter' || command || event.shiftKey) return
            const next = continueList(selection(area))
            if (!next) return
            event.preventDefault()
            apply(area, next)
          }}
          className={`${SAME} ${className} field-sizing-content relative max-h-72 resize-none bg-transparent text-transparent caret-ink outline-none [scrollbar-width:none] placeholder:text-mute`}
        />
        {search && people.length > 0 && (
          <ul
            id={id}
            role="listbox"
            className="drop absolute z-20 w-72 max-w-full rounded-xl border border-line bg-soft p-1.5 shadow-2xl"
            style={{ top: search.y + 6, left: `min(${search.x}px, max(0px, 100% - 18rem))` }}
          >
            {people.map((person, index) => (
              <li
                key={person.id}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === active}
                onPointerDown={(event) => {
                  event.preventDefault()
                  mention.choose(person)
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg p-2 text-base hover:bg-line aria-selected:bg-volt"
              >
                <Avatar person={person} className="size-9 text-sm" />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate font-semibold">{person.name}</span>
                  <span className="block truncate text-sm opacity-70">@{person.username}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {rungs.length > 0 && (
        <div className="drop max-w-xl py-2">
          <Ladder rungs={rungs} label={({ label }) => spansText(label)} />
        </div>
      )}
      {extra}
      <div className="flex flex-wrap items-center justify-between gap-2 empty:hidden">
        {open && <Tools box={box} />}
        {footer}
      </div>
    </div>
  )
}
