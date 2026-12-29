import { type Kind, MARKER, MARKS, type Style } from '../parse'

export type Block = { kind: Kind; text: string }
export type Point = { block: number; at: number }
export type State = { doc: Block[]; from: Point; to: Point }

const PREFIX: Record<Exclude<Kind, 'number'>, string> = {
  plain: '',
  title: '# ',
  heading: '## ',
  quote: '> ',
  bullet: '- ',
  todo: '- [ ] ',
  done: '- [x] ',
  divider: '---',
}
const FOLLOWS: Partial<Record<Kind, Kind>> = { quote: 'quote', bullet: 'bullet', number: 'number', todo: 'todo', done: 'todo' }

export const isCollapsed = ({ from, to }: State) => from.block === to.block && from.at === to.at
export const at = (doc: Block[], point: Point): State => ({ doc, from: point, to: point })
export const blockAt = (doc: Block[], index: number): Block => doc[index] ?? { kind: 'plain', text: '' }

export function readBlock(text: string): Block {
  for (const [kind, pattern] of MARKS) {
    const marker = text.match(pattern)?.[0]
    if (marker) return { kind, text: text.slice(marker.length) }
  }
  return { kind: 'plain', text }
}

export const readDoc = (text: string) => text.replaceAll('\r\n', '\n').split('\n').map(readBlock)

export function numberAt(doc: Block[], index: number) {
  let count = 1
  while (doc[index - count]?.kind === 'number') count++
  return count
}

export const writeDoc = (doc: Block[]) =>
  doc.map(({ kind, text }, index) => (kind === 'number' ? `${numberAt(doc, index)}. ` : PREFIX[kind]) + text).join('\n')

function settle(state: State): State {
  const { block: index, at: caret } = state.to
  const block = blockAt(state.doc, index)
  const found = readBlock(block.text)
  const repeated = found.kind === block.kind && block.kind in FOLLOWS && caret === block.text.length - found.text.length
  if (repeated) return at(state.doc.with(index, found), { block: index, at: 0 })
  if (block.kind !== 'plain' && block.kind !== 'bullet') return state
  if (found.kind === 'plain' || (block.kind === 'bullet' && found.kind !== 'todo' && found.kind !== 'done')) return state
  const doc = state.doc.with(index, found)
  if (found.kind === 'divider') return at(doc.toSpliced(index + 1, 0, { kind: 'plain', text: '' }), { block: index + 1, at: 0 })
  return at(doc, { block: index, at: Math.max(0, caret - (block.text.length - found.text.length)) })
}

export function replace({ doc, from, to }: State, text: string): State {
  const first = blockAt(doc, from.block)
  const head = first.text.slice(0, from.at)
  const tail = blockAt(doc, to.block).text.slice(to.at)
  const [start = '', ...rest] = text.replaceAll('\r\n', '\n').split('\n')
  const opening = first.kind === 'divider' ? { kind: 'plain' as const, text: start } : { ...first, text: head + start }
  const middle = [opening, ...rest.map(readBlock)].map((block, index) =>
    index === 0 && rest.length > 0 && block.kind === 'plain' ? readBlock(block.text) : block,
  )
  const last = middle.at(-1) ?? opening
  const caret = { block: from.block + middle.length - 1, at: last.text.length }
  const joined = middle.with(-1, { ...last, text: last.text + tail })
  const next = at(doc.toSpliced(from.block, to.block - from.block + 1, ...joined), caret)
  return text ? settle(next) : next
}

export function split(state: State): State {
  const { doc, from } = isCollapsed(state) ? state : replace(state, '')
  const { kind, text } = blockAt(doc, from.block)
  const next = FOLLOWS[kind]
  if (next && !text) return at(doc.with(from.block, { kind: 'plain', text: '' }), { block: from.block, at: 0 })
  const above = { kind: from.at === 0 && !next ? ('plain' as const) : kind, text: text.slice(0, from.at) }
  const below = { kind: from.at === 0 && !next ? kind : (next ?? 'plain'), text: text.slice(from.at) }
  return at(doc.toSpliced(from.block, 1, above, below), { block: from.block + 1, at: 0 })
}

export function eraseStart({ doc, from }: State): State {
  const { kind, text } = blockAt(doc, from.block)
  if (kind !== 'plain') return at(doc.with(from.block, { kind: 'plain', text }), { block: from.block, at: 0 })
  if (from.block === 0) return at(doc, from)
  const above = blockAt(doc, from.block - 1)
  if (above.kind === 'divider') return at(doc.toSpliced(from.block - 1, 1), { block: from.block - 1, at: 0 })
  return at(doc.toSpliced(from.block - 1, 2, { ...above, text: above.text + text }), { block: from.block - 1, at: above.text.length })
}

export function toggleKind({ doc, from, to }: State, kind: Kind): State {
  const chosen = doc.slice(from.block, to.block + 1)
  const on = chosen.every((block) => block.kind === kind)
  const next = chosen.map((block) => (block.kind === 'divider' ? block : { ...block, kind: on ? ('plain' as const) : kind }))
  return { doc: doc.toSpliced(from.block, chosen.length, ...next), from, to }
}

export const toggleDone = (state: State, index: number): State => {
  const block = blockAt(state.doc, index)
  return { ...state, doc: state.doc.with(index, { ...block, kind: block.kind === 'done' ? 'todo' : 'done' }) }
}

export function insertDivider(state: State): State {
  const { doc, from } = state
  const { text } = blockAt(doc, from.block)
  const added: Block[] = [{ kind: 'divider', text: '' }, { kind: 'plain', text: '' }]
  const next = text ? doc.toSpliced(from.block + 1, 0, ...added) : doc.toSpliced(from.block, 1, ...added)
  return at(next, { block: from.block + (text ? 2 : 1), at: 0 })
}

export function insertLift(state: State, unit: string): State {
  const { doc, from } = replace(state, '')
  const load = unit === 'lb' ? '225' : '100'
  const gap = /\S$/.test(blockAt(doc, from.block).text.slice(0, from.at)) ? ' ' : ''
  const next = replace(at(doc, from), `${gap}${load}${unit} x 5`)
  const start = from.at + gap.length
  return { doc: next.doc, from: { block: from.block, at: start }, to: { block: from.block, at: start + load.length } }
}

export function toggleStyle(state: State, style: Style): State {
  const { doc, from, to } = state
  const marker = MARKER[style]
  const size = marker.length
  const single = from.block === to.block
  let start = from.at
  let end = to.at
  const next = doc.map((block, index) => {
    if (index < from.block || index > to.block || block.kind === 'divider') return block
    const { text } = block
    let a = index === from.block ? from.at : 0
    let b = index === to.block ? to.at : text.length
    const chosen = text.slice(a, b)
    a += chosen.length - chosen.trimStart().length
    b = Math.max(a, b - (chosen.length - chosen.trimEnd().length))
    if (a === b && !single) return block
    const partOfBold = marker === '*' && text[a - 2] === '*' && text[a - 3] !== '*'
    const on = !partOfBold && text.slice(a - size, a) === marker && text.slice(b, b + size) === marker && a >= size
    if (index === from.block) start = on ? a - size : a + size
    if (index === to.block) end = on ? b - size : b + size
    return { ...block, text: on ? text.slice(0, a - size) + text.slice(a, b) + text.slice(b + size) : text.slice(0, a) + marker + text.slice(a, b) + marker + text.slice(b) }
  })
  return { doc: next, from: { ...from, at: start }, to: { ...to, at: end } }
}

export function slice({ doc, from, to }: State) {
  if (from.block === to.block) return blockAt(doc, from.block).text.slice(from.at, to.at)
  const first = blockAt(doc, from.block)
  const last = blockAt(doc, to.block)
  const inner = doc.slice(from.block + 1, to.block)
  return writeDoc([
    from.at === 0 ? first : { kind: 'plain', text: first.text.slice(from.at) },
    ...inner,
    { ...last, text: last.text.slice(0, to.at) },
  ])
}

export type Query = { kind: 'slash' | 'mention'; term: string; from: Point }

export function queryAt(state: State): Query | null {
  if (!isCollapsed(state)) return null
  const { block, at: caret } = state.from
  const before = blockAt(state.doc, block).text.slice(0, caret)
  const mention = before.match(/(?:^|[\s(*=])@([a-z0-9_]{1,30})$/i)?.[1]
  if (mention) return { kind: 'mention', term: mention.toLowerCase(), from: { block, at: caret - mention.length - 1 } }
  const slash = before.match(/(?:^|\s)\/([\p{L}\d]{0,20})$/u)?.[1]
  return slash === undefined ? null : { kind: 'slash', term: slash.toLowerCase(), from: { block, at: caret - slash.length - 1 } }
}
