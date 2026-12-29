import type { Style } from '../parse'
import {
  at,
  blockAt,
  eraseStart,
  isCollapsed,
  type Point,
  readDoc,
  replace,
  slice,
  split,
  type State,
  toggleDone,
  toggleStyle,
  writeDoc,
} from './doc'
import { forget, place, pointOf, readSurface, render, reveal } from './surface'

const PAUSE = 700
const PAST = 200
const SHORTCUTS: Record<string, Style> = { b: 'bold', i: 'italic', h: 'mark', e: 'code' }
const FORMATS: Record<string, Style> = { formatBold: 'bold', formatItalic: 'italic', formatStrikeThrough: 'strike' }

type Options = { limit: number; onChange: (text: string) => void; onMove: (state: State | null) => void }
export type EditorHandle = ReturnType<typeof mountEditor>

export function mountEditor(root: HTMLElement, { limit, onChange, onMove }: Options) {
  let state: State = at(readDoc(''), { block: 0, at: 0 })
  let past: State[] = []
  let future: State[] = []
  let typedAt = 0
  let composing = false
  let written = ''

  const show = (next: State, focus = true) => {
    state = next
    render(root, state.doc)
    reveal(root, focus ? state.to : null)
    if (focus) place(root, state.doc, state.from, state.to)
  }

  const publish = () => {
    written = writeDoc(state.doc)
    onChange(written)
    onMove(state)
  }

  const remember = (typing: boolean) => {
    const now = performance.now()
    if (!typing || now - typedAt > PAUSE) past = [...past.slice(-PAST), state]
    typedAt = typing ? now : 0
    future = []
  }

  const commit = (next: State, typing = false) => {
    const size = writeDoc(next.doc).length
    if (size > limit && size > written.length) return
    remember(typing)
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

  const erase = (event: InputEvent) => {
    if (!isCollapsed(state)) return commit(replace(state, ''))
    const backward = event.inputType.endsWith('Backward')
    if (backward && state.from.at === 0) return commit(eraseStart(state))
    const { block, at: caret } = state.from
    if (!backward && caret === blockAt(state.doc, block).text.length) {
      if (block + 1 >= state.doc.length) return
      if (blockAt(state.doc, block + 1).kind === 'divider') return commit(at(state.doc.toSpliced(block + 1, 1), state.from))
      return commit(replace({ doc: state.doc, from: state.from, to: { block: block + 1, at: 0 } }, ''))
    }
    const range = event.getTargetRanges()[0]
    const target = range && between(range)
    const usable = target && !isCollapsed(target) && target.from.block === block && target.to.block === block
    const step: Point = { block, at: caret + (backward ? -1 : 1) }
    commit(replace(usable ? target : { doc: state.doc, from: backward ? step : state.from, to: backward ? state.from : step }, ''), true)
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
    if (style) return commit(toggleStyle(state, style))
    const text = event.data ?? event.dataTransfer?.getData('text/plain')
    if (!text) return
    const range = inputType === 'insertReplacementText' ? event.getTargetRanges()[0] : undefined
    commit(replace(range ? between(range) : state, text), inputType === 'insertText')
  }

  const absorb = () => {
    const doc = readSurface(root)
    const caret = selected()?.to ?? state.to
    state = at(doc, caret)
    if (!composing) {
      forget(root)
      show(settleTyped(state))
    }
    publish()
  }

  const settleTyped = (current: State) => {
    const { block, at: caret } = current.to
    const { text } = blockAt(current.doc, block)
    const letter = text.slice(caret - 1, caret)
    return letter ? replace({ doc: current.doc, from: { block, at: caret - 1 }, to: current.to }, letter) : current
  }

  const start = () => {
    composing = true
    state = selected() ?? state
    remember(false)
  }
  const finish = () => {
    composing = false
    absorb()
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
    commit(toggleStyle(selected() ?? state, style))
  }

  const copy = (event: ClipboardEvent) => {
    const chosen = selected()
    if (!chosen || isCollapsed(chosen)) return
    event.preventDefault()
    event.clipboardData?.setData('text/plain', slice(chosen))
    if (event.type === 'cut') commit(replace(chosen, ''))
  }

  const move = () => {
    if (composing) return
    const chosen = selected()
    if (!chosen) return
    state = chosen
    reveal(root, state.to)
    onMove(state)
  }

  const leave = () => {
    reveal(root, null)
    onMove(null)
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
  root.addEventListener('input', absorb, { signal })
  root.addEventListener('compositionstart', start, { signal })
  root.addEventListener('compositionend', finish, { signal })
  root.addEventListener('keydown', keyDown, { signal })
  root.addEventListener('copy', copy, { signal })
  root.addEventListener('cut', copy, { signal })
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
    destroy: () => stop.abort(),
  }
}
