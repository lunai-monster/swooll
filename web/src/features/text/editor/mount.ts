import { plain, type Style } from '../parse'
import {
  at,
  blockAt,
  eraseLetter,
  eraseStart,
  flip,
  isAtEnd,
  isAtStart,
  isCollapsed,
  readDoc,
  replace,
  sharedStyles,
  slice,
  split,
  type State,
  toggleDone,
  toggleStyle,
  writeDoc,
} from './doc'
import { forget, place, pointOf, readSurface, render } from './surface'

const PAUSE = 700
const PAST = 200
const RICH = 'text/x-swooll'
const SHORTCUTS: Record<string, Style> = { b: 'bold', i: 'italic', h: 'mark', e: 'code' }
const FORMATS: Record<string, Style> = { formatBold: 'bold', formatItalic: 'italic', formatStrikeThrough: 'strike' }

type Options = { limit: number; onChange: (text: string) => void; onMove: (state: State | null, styles: Style[], typed: boolean) => void }
export type EditorHandle = ReturnType<typeof mountEditor>

export function mountEditor(root: HTMLElement, { limit, onChange, onMove }: Options) {
  let state: State = at(readDoc(''), { block: 0, at: 0 })
  let past: State[] = []
  let future: State[] = []
  let typedAt = 0
  let composing: State | null = null
  let ink: Style[] | null = null
  let written = ''

  const show = (next: State, focus = true) => {
    state = next
    render(root, state.doc)
    if (focus) place(root, state.doc, state.from, state.to)
  }

  const tell = (typed = false) => onMove(state, ink ?? sharedStyles(state), typed)

  const publish = () => {
    written = writeDoc(state.doc)
    onChange(written)
    tell(true)
  }

  const remember = (typing: boolean) => {
    const now = performance.now()
    if (!typing || now - typedAt > PAUSE) past = [...past.slice(-PAST), state]
    typedAt = typing ? now : 0
    future = []
  }

  const commit = (next: State, typing = false, styles: Style[] | null = null) => {
    const size = writeDoc(next.doc).length
    if (size > limit && size > written.length) return
    remember(typing)
    ink = styles
    show(next)
    publish()
  }

  const travel = (back: boolean) => {
    const target = (back ? past : future).at(-1)
    if (!target) return
    if (back) {
      past = past.slice(0, -1)
      future = [...future, state]
    } else {
      future = future.slice(0, -1)
      past = [...past, state]
    }
    typedAt = 0
    ink = null
    show(target)
    publish()
  }

  const between = (range: { startContainer: Node; startOffset: number; endContainer: Node; endOffset: number }): State => ({
    doc: state.doc,
    from: pointOf(root, range.startContainer, range.startOffset),
    to: pointOf(root, range.endContainer, range.endOffset),
  })

  const selected = () => {
    const selection = getSelection()
    if (!selection?.rangeCount || !root.contains(selection.anchorNode)) return null
    return between(selection.getRangeAt(0))
  }

  const insert = (target: State, text: string, typing: boolean) => {
    const styles = ink ?? sharedStyles(at(target.doc, target.from))
    commit(replace(target, text, ink ?? undefined), typing, styles.length > 0 && !text.includes('\n') ? styles : null)
  }

  const format = (style: Style) => {
    if (!isCollapsed(state)) return commit(toggleStyle(state, style))
    ink = flip(ink ?? sharedStyles(state), style)
    tell()
  }

  const erase = (event: InputEvent) => {
    if (!isCollapsed(state)) return commit(replace(state, ''))
    const backward = event.inputType.endsWith('Backward')
    if (backward && isAtStart(state)) return commit(eraseStart(state))
    const { block } = state.from
    if (!backward && isAtEnd(state)) {
      if (block + 1 >= state.doc.length) return
      if (blockAt(state.doc, block + 1).kind === 'divider') return commit(at(state.doc.toSpliced(block + 1, 1), state.from))
      return commit(replace({ doc: state.doc, from: state.from, to: { block: block + 1, at: 0 } }, ''))
    }
    const range = event.getTargetRanges()[0]
    const target = range && between(range)
    const usable = target && slice(target) !== '' && target.from.block === block && target.to.block === block
    commit(usable ? replace(target, '') : eraseLetter(state, backward), true)
  }

  const beforeInput = (event: InputEvent) => {
    if (event.isComposing || !event.cancelable || event.inputType === 'insertCompositionText') return
    state = selected() ?? state
    event.preventDefault()
    const { inputType } = event
    if (inputType === 'historyUndo' || inputType === 'historyRedo') return travel(inputType === 'historyUndo')
    if (inputType.startsWith('delete')) return erase(event)
    if (inputType === 'insertParagraph' || inputType === 'insertLineBreak') return commit(split(state))
    const style = FORMATS[inputType]
    if (style) return format(style)
    const text = event.data ?? event.dataTransfer?.getData('text/plain')
    if (!text) return
    const range = inputType === 'insertReplacementText' ? event.getTargetRanges()[0] : undefined
    insert(range ? between(range) : state, text, inputType === 'insertText')
  }

  const absorb = () => {
    const doc = readSurface(root)
    const base = composing ?? state
    const caret = selected()?.to ?? state.to
    const changed = doc.findIndex((block, index) => block.text !== base.doc[index]?.text)
    const before = blockAt(base.doc, changed).text
    const after = blockAt(doc, changed).text
    let head = 0
    while (head < before.length && before[head] === after[head]) head++
    let tail = 0
    while (tail < Math.min(before.length, after.length) - head && before.at(-1 - tail) === after.at(-1 - tail)) tail++
    const target = { doc: base.doc, from: { block: changed, at: head }, to: { block: changed, at: before.length - tail } }
    forget(root)
    if (doc.length !== base.doc.length) show(at(doc, caret))
    else if (changed < 0) show(at(base.doc, caret))
    else {
      const styles = ink ?? sharedStyles(at(base.doc, target.from))
      const next = replace(target, after.slice(head, after.length - tail), ink ?? undefined)
      ink = styles.length > 0 ? styles : null
      show(next)
    }
    publish()
  }

  const input = () => {
    if (!composing) return absorb()
    state = at(readSurface(root), selected()?.to ?? state.to)
    publish()
  }
  const start = () => {
    state = selected() ?? state
    remember(false)
    composing = state
  }
  const finish = () => {
    absorb()
    composing = null
  }

  const keyDown = (event: KeyboardEvent) => {
    if (event.isComposing || event.defaultPrevented) return
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return
    const key = event.key.toLowerCase()
    if (key === 'enter') return event.preventDefault()
    if (key === 'z' || key === 'y') {
      event.preventDefault()
      return travel(key === 'z' && !event.shiftKey)
    }
    const style = event.shiftKey ? (key === 's' || key === 'x' ? 'strike' : undefined) : SHORTCUTS[key]
    if (!style) return
    event.preventDefault()
    state = selected() ?? state
    format(style)
  }

  const copy = (event: ClipboardEvent) => {
    const chosen = selected()
    if (!chosen || isCollapsed(chosen)) return
    event.preventDefault()
    event.clipboardData?.setData('text/plain', plain(slice(chosen)))
    event.clipboardData?.setData(RICH, slice(chosen))
    if (event.type === 'cut') commit(replace(chosen, ''))
  }

  const paste = (event: ClipboardEvent) => {
    const text = event.clipboardData?.getData(RICH) || event.clipboardData?.getData('text/plain')
    if (event.defaultPrevented || !text) return
    event.preventDefault()
    insert(selected() ?? state, text, false)
  }

  const move = () => {
    if (composing) return
    const chosen = selected()
    if (!chosen) return
    const moved = chosen.from.block !== state.from.block || chosen.from.at !== state.from.at || !isCollapsed(chosen)
    if (moved) ink = null
    state = chosen
    tell()
  }

  const leave = () => {
    onMove(null, [], false)
  }

  const tick = (event: PointerEvent) => {
    const line = event.target
    if (!(line instanceof HTMLElement) || !line.matches('.box')) return
    if (event.clientX - line.getBoundingClientRect().left > parseFloat(getComputedStyle(line).paddingLeft)) return
    event.preventDefault()
    commit(toggleDone(state, [...root.children].indexOf(line)))
  }

  const stop = new AbortController()
  const { signal } = stop
  root.addEventListener('beforeinput', beforeInput, { signal })
  root.addEventListener('input', input, { signal })
  root.addEventListener('compositionstart', start, { signal })
  root.addEventListener('compositionend', finish, { signal })
  root.addEventListener('keydown', keyDown, { signal })
  root.addEventListener('copy', copy, { signal })
  root.addEventListener('cut', copy, { signal })
  root.addEventListener('paste', paste, { signal })
  root.addEventListener('blur', leave, { signal })
  root.addEventListener('pointerdown', tick, { signal })
  document.addEventListener('selectionchange', move, { signal })
  show(state, false)

  return {
    load(text: string) {
      if (text === written) return
      written = text
      past = []
      future = []
      const doc = readDoc(text)
      const block = doc.length - 1
      show(at(doc, { block, at: blockAt(doc, block).text.length }), document.activeElement === root)
    },
    change(edit: (state: State) => State) {
      root.focus()
      commit(edit(state))
    },
    format(style: Style) {
      root.focus()
      format(style)
    },
    destroy: () => stop.abort(),
  }
}
