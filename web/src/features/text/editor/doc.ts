import { type Kind, MARKS, type Style } from '../parse'
import { type Glyph, indexAt, readGlyphs, stylesAt, wordAround, writeGlyphs } from './glyphs'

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

const styled = (letters: string, styles: Style[], href: string | null = null): Glyph[] =>
  letters.split('').map((letter) => ({ letter, styles, href }))

function cutAt(doc: Block[], { block, at: caret }: Point) {
  const glyphs = readGlyphs(blockAt(doc, block).text)
  const index = indexAt(glyphs, caret)
  return { before: glyphs.slice(0, index), after: glyphs.slice(index) }
}

const endOf = (starts: number[], count: number) => (count === 0 ? 0 : (starts[count - 1] ?? 0) + 1)
const textOf = (glyphs: Glyph[]) => writeGlyphs(glyphs).text

export const isAtStart = ({ doc, from }: State) => cutAt(doc, from).before.length === 0
export const isAtEnd = ({ doc, from }: State) => cutAt(doc, from).after.length === 0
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

export function replace(state: State, text: string, ink?: Style[]): State {
  const { doc, from, to } = state
  const first = blockAt(doc, from.block)
  const { before } = cutAt(doc, from)
  const { after } = cutAt(doc, to)
  const [start = '', ...rest] = text.replaceAll('\r\n', '\n').split('\n')
  const last = before.at(-1)
  const href = last && last.href === after[0]?.href ? last.href : null
  const styles = ink ?? stylesAt(first.text, from.at)
  if (ink && start) {
    const word = before.findLastIndex(({ letter }) => letter.trim())
    const shared = ink.filter((style) => before[word]?.styles.includes(style))
    for (let index = word + 1; index < before.length; index++) {
      const space = before[index]
      if (space) before[index] = { ...space, styles: [...new Set([...space.styles, ...shared])] }
    }
  }
  const head = [...before, ...styled(start, styles, href)]
  const opening = first.kind === 'divider' ? 'plain' : first.kind
  const index = from.block + rest.length
  if (rest.length === 0) {
    const { text: joined, starts } = writeGlyphs([...head, ...after])
    const next = at(doc.toSpliced(from.block, to.block - from.block + 1, { kind: opening, text: joined }), { block: index, at: endOf(starts, head.length) })
    return text ? settle(next) : next
  }
  const top: Block = { kind: opening, text: textOf(head) }
  const middle = [opening === 'plain' ? readBlock(top.text) : top, ...rest.map(readBlock)]
  const bottom = middle.at(-1) ?? top
  const glyphs = readGlyphs(bottom.text)
  const { text: joined, starts } = writeGlyphs([...glyphs, ...after])
  const caret = { block: index, at: endOf(starts, glyphs.length) }
  return settle(at(doc.toSpliced(from.block, to.block - from.block + 1, ...middle.with(-1, { ...bottom, text: joined })), caret))
}

export function eraseLetter(state: State, backward: boolean): State {
  const { doc, from } = state
  const { before, after } = cutAt(doc, from)
  const kept = backward ? before.slice(0, -1) : before
  const { text, starts } = writeGlyphs([...kept, ...(backward ? after : after.slice(1))])
  return at(doc.with(from.block, { ...blockAt(doc, from.block), text }), { block: from.block, at: endOf(starts, kept.length) })
}

export function split(state: State): State {
  const { doc, from } = isCollapsed(state) ? state : replace(state, '')
  const { kind, text } = blockAt(doc, from.block)
  const next = FOLLOWS[kind]
  if (next && !text) return at(doc.with(from.block, { kind: 'plain', text: '' }), { block: from.block, at: 0 })
  const { before, after } = cutAt(doc, from)
  const whole = before.length === 0 && !next
  const above = { kind: whole ? ('plain' as const) : kind, text: textOf(before) }
  const below = { kind: whole ? kind : (next ?? 'plain'), text: textOf(after) }
  return at(doc.toSpliced(from.block, 1, above, below), { block: from.block + 1, at: 0 })
}

export function eraseStart({ doc, from }: State): State {
  const { kind, text } = blockAt(doc, from.block)
  if (kind !== 'plain') return at(doc.with(from.block, { kind: 'plain', text }), { block: from.block, at: 0 })
  if (from.block === 0) return at(doc, from)
  const above = blockAt(doc, from.block - 1)
  if (above.kind === 'divider') return at(doc.toSpliced(from.block - 1, 1), { block: from.block - 1, at: 0 })
  const head = readGlyphs(above.text)
  const joined = writeGlyphs([...head, ...readGlyphs(text)])
  const caret = { block: from.block - 1, at: endOf(joined.starts, head.length) }
  return at(doc.toSpliced(from.block - 1, 2, { ...above, text: joined.text }), caret)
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
  const load = unit === 'lb' ? '225' : '100'
  const gap = /\S/.test(cutAt(state.doc, state.from).before.at(-1)?.letter ?? '') ? ' ' : ''
  const lift = `${load}${unit} x 5`
  const { doc, to } = replace(state, gap + lift)
  const start = to.at - lift.length
  return { doc, from: { ...to, at: start }, to: { ...to, at: start + load.length } }
}

function chosenIn({ doc, from, to }: State, index: number) {
  const glyphs = readGlyphs(blockAt(doc, index).text)
  let a = index === from.block ? indexAt(glyphs, from.at) : 0
  let b = index === to.block ? indexAt(glyphs, to.at) : glyphs.length
  while (a < b && !glyphs[a]?.letter.trim()) a++
  while (b > a && !glyphs[b - 1]?.letter.trim()) b--
  return { glyphs, a, b }
}

export function sharedStyles(state: State): Style[] {
  if (isCollapsed(state)) return stylesAt(blockAt(state.doc, state.from.block).text, state.from.at)
  const letters = state.doc.flatMap((_, index) => {
    if (index < state.from.block || index > state.to.block) return []
    const { glyphs, a, b } = chosenIn(state, index)
    return glyphs.slice(a, b).filter(({ letter }) => letter.trim())
  })
  return letters[0]?.styles.filter((style) => letters.every(({ styles }) => styles.includes(style))) ?? []
}

export const flip = (styles: Style[], style: Style) =>
  styles.includes(style) ? styles.filter((other) => other !== style) : [...styles, style]

export function toggleStyle(state: State, style: Style): State {
  const { doc } = state
  const on = sharedStyles(state).includes(style)
  let { from, to } = state
  const next = doc.map((block, index) => {
    if (index < from.block || index > to.block || block.kind === 'divider') return block
    const { glyphs, ...range } = chosenIn(state, index)
    if (range.a === range.b) return block
    const [a, b] = style === 'italic' ? wordAround(glyphs, range.a, range.b) : [range.a, range.b]
    const changed = glyphs.map((glyph, position): Glyph => {
      if (position < a || position >= b || (style === 'code' && glyph.letter === '`')) return glyph
      const others = glyph.styles.filter((other) => other !== style)
      return on ? { ...glyph, styles: others } : { ...glyph, styles: [...others, style], href: style === 'code' ? null : glyph.href }
    })
    const { text, starts } = writeGlyphs(changed)
    if (index === from.block) from = { ...from, at: starts[a] ?? 0 }
    if (index === to.block) to = { ...to, at: endOf(starts, b) }
    return { ...block, text }
  })
  return { doc: next, from, to }
}

export function slice(state: State) {
  const { doc, from, to } = state
  const { before } = cutAt(doc, to)
  const start = cutAt(doc, from).before.length
  if (from.block === to.block) return textOf(before.slice(start))
  const first = blockAt(doc, from.block)
  return writeDoc([
    start === 0 ? first : { kind: 'plain', text: textOf(cutAt(doc, from).after) },
    ...doc.slice(from.block + 1, to.block),
    { ...blockAt(doc, to.block), text: textOf(before) },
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
