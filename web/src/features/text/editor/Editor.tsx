import { type ReactNode, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '~/features/session/useSession'
import { Ladder } from '../Lifts'
import { type Kind, readBlocks, spansText, type Style } from '../parse'
import { blockAt, type State } from './doc'
import { Menu } from './Menu'
import { type EditorHandle, mountEditor } from './mount'
import { Tools } from './Tools'
import { useMenu } from './useMenu'

type Props = {
  label: string
  value: string
  onChange: (value: string) => void
  limit: number
  open: boolean
  tinted?: boolean
  above?: boolean
  className: string
  extra?: ReactNode
  footer?: ReactNode
}

export function Editor({ label, value, onChange, limit, open, tinted = false, above = false, className, extra, footer }: Props) {
  const { t } = useSession()
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorHandle>(null)
  const menu = useMenu(() => editor.current)
  const [active, setActive] = useState<{ kind: Kind | null; styles: Style[] }>({ kind: null, styles: [] })
  const look = (surface: HTMLElement, state: State | null, styles: Style[], typed: boolean) => {
    menu.look(surface, state, typed)
    setActive({ kind: state && blockAt(state.doc, state.from.block).kind, styles })
  }
  const latest = useRef({ onChange, look })
  const rungs = useMemo(() => readBlocks(value).flatMap((block) => (block.kind === 'ladder' ? block.rungs : [])), [value])
  const listed = menu.open !== null && menu.items.length > 0

  useLayoutEffect(() => {
    latest.current = { onChange, look }
  })
  useLayoutEffect(() => {
    const surface = root.current
    if (!surface) return
    const mounted = mountEditor(surface, {
      limit,
      onChange: (text) => latest.current.onChange(text),
      onMove: (state, styles, typed) => latest.current.look(surface, state, styles, typed),
    })
    editor.current = mounted
    return mounted.destroy
  }, [limit])
  useEffect(() => {
    editor.current?.load(value)
  }, [value])

  const tint = tinted ? 'tinted' : ''
  return (
    <div className={`grid min-w-0 gap-x-3 gap-y-2 ${open ? 'grid-cols-[minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)_auto] items-center'}`}>
      <div className="relative min-w-0">
        <div
          ref={root}
          contentEditable
          suppressContentEditableWarning
          suppressHydrationWarning
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          aria-autocomplete="list"
          aria-controls={listed ? id : undefined}
          aria-activedescendant={listed ? `${id}-${menu.active}` : undefined}
          spellCheck
          onKeyDown={menu.onKeyDown}
          className={`${className} ${tinted ? 'tinted max-h-[60dvh]' : 'max-h-96'} cursor-text overflow-y-auto whitespace-pre-wrap caret-glow outline-none [overflow-wrap:anywhere] [scrollbar-width:none]`}
        />
        {value === '' && (
          <div aria-hidden="true" className={`${className} ${tint} pointer-events-none absolute inset-0 truncate border-transparent bg-transparent text-mute`}>
            {open ? t('format.hint') : label}
          </div>
        )}
        {menu.open && listed && (
          <Menu id={id} items={menu.items} active={menu.active} x={menu.open.x} y={above ? null : menu.open.y} onChoose={menu.choose} />
        )}
      </div>
      {rungs.length > 0 && (
        <div className="drop max-w-xl py-2">
          <Ladder rungs={rungs} label={({ label }) => spansText(label)} />
        </div>
      )}
      {extra}
      <div className="flex flex-wrap items-center justify-between gap-2 empty:hidden">
        {open && <Tools {...active} onStyle={(style) => editor.current?.format(style)} onEdit={(edit) => editor.current?.change(edit)} className={tint} />}
        {footer}
      </div>
    </div>
  )
}
