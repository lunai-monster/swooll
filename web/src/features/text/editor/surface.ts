import { type Kind, MARKER, readSpans, type Span } from '../parse'
import { type Block, blockAt, numberAt, type Point } from './doc'

const LOOK: Record<Kind, string> = {
  plain: '',
  title: 'text-[1.6em]/[1.2] font-semibold tracking-[-0.03em]',
  heading: 'text-[1.25em]/[1.3] font-semibold tracking-[-0.02em]',
  quote: 'border-l-4 border-glow pl-4 italic opacity-85',
  bullet: 'pl-[1.4em] before:absolute before:left-[0.4em] before:text-glow before:content-["•"]',
  number: 'pl-[1.7em] before:absolute before:left-0 before:font-semibold before:text-glow before:tabular-nums before:content-[attr(data-number)]',
  todo: 'box pl-[1.6em]',
  done: 'box pl-[1.6em] text-mute line-through',
  divider: 'my-3 h-0.5 bg-line',
}
const INK = {
  bold: 'font-extrabold',
  italic: 'italic',
  mark: 'rounded-sm bg-glow/30',
  strike: 'line-through opacity-60',
  code: 'rounded-sm bg-line px-[0.2em]',
}

function element(className: string, ...children: Node[]) {
  const span = document.createElement('span')
  span.className = className
  span.append(...children)
  return span
}

const tick = (text: string) => element('tick', new Text(text))

function draw(span: Span): Node {
  if (span.kind === 'text') return new Text(span.text)
  if (span.kind === 'lift') return element('lit rounded-md bg-glow px-[0.3em] font-semibold text-page', new Text(span.text))
  if (span.kind === 'mention' || (span.kind === 'link' && span.text === span.href)) return element('text-glow', new Text(span.text))
  const styled =
    span.kind === 'link'
      ? element('text-glow underline underline-offset-4', tick('['), new Text(span.label), tick(`](${span.href})`))
      : element(INK[span.kind], tick(MARKER[span.kind]), ...span.spans.map(draw), tick(MARKER[span.kind]))
  styled.dataset.mark = ''
  return styled
}

const drawn = new WeakMap<Element, string>()
export const forget = (root: HTMLElement) => [...root.children].forEach((child) => drawn.delete(child))

export function render(root: HTMLElement, doc: Block[]) {
  for (const node of [...root.childNodes]) if (!(node instanceof HTMLElement)) node.remove()
  while (root.children.length > doc.length) root.lastElementChild?.remove()
  doc.forEach((block, index) => {
    let line = root.children[index]
    if (!(line instanceof HTMLElement)) {
      line = document.createElement('div')
      root.append(line)
    }
    const number = block.kind === 'number' ? `${numberAt(doc, index)}.` : ''
    const key = `${block.kind}|${number}|${block.text}`
    if (!(line instanceof HTMLElement) || drawn.get(line) === key) return
    drawn.set(line, key)
    line.className = `relative ${LOOK[block.kind]}`
    line.dataset.kind = block.kind
    line.dataset.number = number
    line.contentEditable = block.kind === 'divider' ? 'false' : 'inherit'
    line.replaceChildren(...(block.kind === 'divider' ? [] : block.text ? readSpans(block.text).map(draw) : [document.createElement('br')]))
  })
}

const KINDS = Object.keys(LOOK)
const isKind = (value: string | undefined): value is Kind => value !== undefined && KINDS.includes(value)

export function readSurface(root: HTMLElement): Block[] {
  const doc = [...root.childNodes].map((node): Block => {
    const kind = node instanceof HTMLElement ? node.dataset.kind : undefined
    return { kind: isKind(kind) ? kind : 'plain', text: (node.textContent ?? '').replaceAll('\n', '') }
  })
  return doc.length > 0 ? doc : [{ kind: 'plain', text: '' }]
}

export function pointOf(root: HTMLElement, node: Node, offset: number): Point {
  if (node === root) {
    if (offset < root.childNodes.length) return { block: offset, at: 0 }
    const last = root.childNodes.length - 1
    return { block: Math.max(0, last), at: root.childNodes[last]?.textContent?.length ?? 0 }
  }
  let line: Node = node
  while (line.parentNode && line.parentNode !== root) line = line.parentNode
  const range = document.createRange()
  range.setStart(line, 0)
  range.setEnd(node, offset)
  return { block: Math.max(0, [...root.childNodes].findIndex((child) => child === line)), at: range.toString().length }
}

export function reveal(root: HTMLElement, point: Point | null) {
  for (const mark of root.querySelectorAll<HTMLElement>('[data-mark]')) {
    const { block, at } = pointOf(root, mark, 0)
    const inside = point !== null && point.block === block && point.at >= at && point.at <= at + (mark.textContent?.length ?? 0)
    mark.toggleAttribute('data-on', inside)
  }
}

function locate(root: HTMLElement, { block, at }: Point): [Node, number] {
  const line = root.childNodes[block]
  if (!line) return [root, 0]
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
  let left = at
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const size = node.textContent?.length ?? 0
    const hidden = node.parentElement?.matches('.tick') && !node.parentElement.parentElement?.hasAttribute('data-on')
    if (left <= size && !hidden) return [node, left]
    left = Math.max(0, left - size)
  }
  return [line, 0]
}

export function place(root: HTMLElement, doc: Block[], from: Point, to: Point) {
  const selection = getSelection()
  if (!selection || blockAt(doc, to.block).kind === 'divider') return
  selection.setBaseAndExtent(...locate(root, from), ...locate(root, to))
  const line = root.children[to.block]
  if (root.scrollHeight > root.clientHeight) void line?.scrollIntoView({ block: 'nearest' })
}

export function pixelOf(root: HTMLElement, point: Point) {
  const range = document.createRange()
  range.setStart(...locate(root, point))
  const spot = range.getBoundingClientRect()
  const area = spot.height > 0 ? spot : root.children[point.block]?.getBoundingClientRect()
  const box = root.getBoundingClientRect()
  return area ? { x: area.left - box.left, y: Math.min(box.height, area.bottom - box.top) } : { x: 0, y: 0 }
}
