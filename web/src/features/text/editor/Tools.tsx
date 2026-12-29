import type { RefObject } from 'react'
import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'
import { apply, type Edit, insertLift, toggleMark, togglePrefix } from './edits'

const TOOLS = [
  ['lift', (edit: Edit, unit: string) => insertLift(edit, unit)],
  ['bold', (edit: Edit) => toggleMark(edit, '**')],
  ['italic', (edit: Edit) => toggleMark(edit, '*')],
  ['mark', (edit: Edit) => toggleMark(edit, '==')],
  ['title', (edit: Edit) => togglePrefix(edit, '# ')],
  ['bullets', (edit: Edit) => togglePrefix(edit, '- ')],
  ['quote', (edit: Edit) => togglePrefix(edit, '> ')],
] as const

const SHORTCUTS: Record<string, string> = { b: '**', i: '*', h: '==' }

export const selection = ({ value, selectionStart, selectionEnd }: HTMLTextAreaElement): Edit => ({
  value,
  start: selectionStart,
  end: selectionEnd,
})

export function shortcut(box: HTMLTextAreaElement, key: string) {
  const marker = SHORTCUTS[key.toLowerCase()]
  if (marker) apply(box, toggleMark(selection(box), marker))
  return marker !== undefined
}

export function Tools({ box }: { box: RefObject<HTMLTextAreaElement | null> }) {
  const { t, unit } = useSession()
  return (
    <div role="toolbar" aria-label={t('format.tools')} className="-ml-2 flex max-sm:w-full max-sm:justify-between sm:gap-0.5">
      {TOOLS.map(([name, change], index) => (
        <button
          key={name}
          type="button"
          title={t(`format.${name}`)}
          aria-label={t(`format.${name}`)}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => box.current && apply(box.current, change(selection(box.current), unit))}
          style={{ animationDelay: `${index * 28}ms` }}
          className={`press drop flex h-10 min-w-8 sm:min-w-10 items-center justify-center gap-1.5 rounded-lg px-1.5 hover:bg-line sm:px-2 ${name === 'lift' ? 'pr-3 font-semibold text-glow' : 'text-mute hover:text-ink'}`}
        >
          <Icon name={name === 'lift' ? 'gym' : name} className="size-5" />
          {name === 'lift' && t('format.lift')}
        </button>
      ))}
    </div>
  )
}
