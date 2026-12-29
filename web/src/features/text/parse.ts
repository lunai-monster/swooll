import type { Unit } from '~/lib/weight'

export type Lift = { weight: number; unit: Unit; reps: number; sets: number | null; source: string }
export type Style = 'bold' | 'italic' | 'mark' | 'strike' | 'code'
export type Span =
  | { kind: 'text'; text: string }
  | { kind: Style; spans: Span[] }
  | { kind: 'mention'; text: string; username: string }
  | { kind: 'link'; text: string; label: string; href: string }
  | { kind: 'lift'; text: string; lift: Lift }
export type Rung = { label: Span[]; lift: Lift }
export type Kind = 'title' | 'heading' | 'quote' | 'bullet' | 'number' | 'todo' | 'done' | 'divider' | 'plain'
export type Line = { kind: Kind; marker: string; spans: Span[] }
export type Block =
  | { kind: 'title' | 'heading' | 'quote' | 'paragraph'; lines: Span[][] }
  | { kind: 'divider' }
  | { kind: 'todos'; items: { done: boolean; spans: Span[] }[] }
  | { kind: 'list'; ordered: boolean; lines: Span[][] }
  | { kind: 'ladder'; rungs: Rung[] }

export const MARKER: Record<Style, string> = { bold: '**', italic: '*', mark: '==', strike: '~~', code: '`' }

const WEIGHT = String.raw`(\d{1,4}(?:[.,]\d{1,2})?)\s?(kg|lb)s?`
const TOKEN = new RegExp(
  [
    '`(?<code>[^`]+)`',
    String.raw`~~(?=\S)(?<strike>.+?)(?<=\S)~~`,
    String.raw`\[(?<label>[^\[\]]+)\]\((?<href>https?:\/\/[^\s()<>]+)\)`,
    String.raw`\*\*(?=\S)(?<bold>.+?)(?<=\S)\*\*(?!\*)`,
    String.raw`==(?=\S)(?<mark>.+?)(?<=\S)==`,
    String.raw`(?<![\w*])\*(?=[^\s*])(?<italic>[^*]*[^\s*])\*(?![\w*])`,
    String.raw`(?<link>\bhttps?:\/\/[^\s<>]*[^\s<>.,;:!?)"'\]*=])`,
    String.raw`(?<![\w@./])@(?<mention>[a-z0-9_]{3,30})(?!\w)`,
    String.raw`(?<![\w.,])(?<heavy>${WEIGHT}\s?(?:[x×]\s?(\d{1,3})|(\d{1,2})\s?[x×]\s?(\d{1,3})))(?![\w]|[.,]\d)`,
    String.raw`(?<![\w.,])(?<volume>(\d{1,2})\s?[x×]\s?(\d{1,3})\s(?:@\s?)?${WEIGHT})(?!\w)`,
  ].join('|'),
  'giu',
)
const HEAVY = new RegExp(String.raw`^${WEIGHT}\s?(?:(\d{1,2})\s?)?[x×]\s?(\d{1,3})$`, 'iu')
const VOLUME = new RegExp(String.raw`^(\d{1,2})\s?[x×]\s?(\d{1,3})\s(?:@\s?)?${WEIGHT}$`, 'iu')

function readLift(source: string): Lift | null {
  const heavy = source.match(HEAVY)
  const volume = heavy ? null : source.match(VOLUME)
  const [weight, unit, sets, reps] = heavy
    ? [heavy[1], heavy[2], heavy[3], heavy[4]]
    : volume
      ? [volume[3], volume[4], volume[1], volume[2]]
      : []
  if (!weight || !unit || !reps) return null
  return {
    weight: Number(weight.replace(',', '.')),
    unit: unit.toLowerCase() === 'kg' ? 'kg' : 'lb',
    reps: Number(reps),
    sets: sets ? Number(sets) : null,
    source,
  }
}

function readToken(text: string, groups: Record<string, string | undefined>): Span {
  if (groups.code) return { kind: 'code', spans: [{ kind: 'text', text: groups.code }] }
  if (groups.strike) return { kind: 'strike', spans: readSpans(groups.strike) }
  if (groups.label && groups.href) return { kind: 'link', text, label: groups.label, href: groups.href }
  if (groups.bold) return { kind: 'bold', spans: readSpans(groups.bold) }
  if (groups.mark) return { kind: 'mark', spans: readSpans(groups.mark) }
  if (groups.italic) return { kind: 'italic', spans: readSpans(groups.italic) }
  if (groups.link) return { kind: 'link', text, label: text.replace(/^https?:\/\/(www\.)?/, ''), href: text }
  if (groups.mention) return { kind: 'mention', text, username: groups.mention.toLowerCase() }
  const lift = readLift(text)
  return lift && lift.weight > 0 && lift.reps > 0 ? { kind: 'lift', text, lift } : { kind: 'text', text }
}

export function readSpans(text: string): Span[] {
  const spans: Span[] = []
  let from = 0
  for (const match of text.matchAll(TOKEN)) {
    if (match.index > from) spans.push({ kind: 'text', text: text.slice(from, match.index) })
    spans.push(readToken(match[0], match.groups ?? {}))
    from = match.index + match[0].length
  }
  if (from < text.length) spans.push({ kind: 'text', text: text.slice(from) })
  return spans
}

export const MARKS = [
  ['divider', /^(?:---+|\*\*\*+)$/],
  ['title', /^#\s+/],
  ['heading', /^#{2,3}\s+/],
  ['quote', /^>\s+/],
  ['done', /^(?:[-•]\s+)?\[x\]\s+/i],
  ['todo', /^(?:[-•]\s+)?\[ ?\]\s+/],
  ['bullet', /^[-•]\s+/],
  ['number', /^\d{1,2}[.)]\s+/],
] as const

export function readLine(text: string): Line {
  for (const [kind, pattern] of MARKS) {
    const marker = text.match(pattern)?.[0]
    if (marker && (kind === 'divider' || marker.length < text.length)) return { kind, marker, spans: readSpans(text.slice(marker.length)) }
  }
  return { kind: 'plain', marker: '', spans: readSpans(text) }
}

export const spanText = (span: Span): string => 
  'spans' in span ? span.spans.map(spanText).join('') : span.kind === 'link' ? span.label : span.text
export const spansText = (spans: Span[]) => spans.map(spanText).join('')

function readRung({ kind, spans }: Line): Rung | null {
  const last = spans.findLast((span) => span.kind !== 'text' || span.text.trim())
  if (last?.kind !== 'lift' || (kind !== 'plain' && kind !== 'bullet')) return null
  const label = spans.slice(0, spans.indexOf(last))
  if (label.some((span) => span.kind === 'lift') || spansText(label).trim().length > 40) return null
  return { label, lift: last.lift }
}

export function readBlocks(text: string): Block[] {
  const blocks: Block[] = []
  let open: Block | null = null
  for (const source of text.replaceAll('\r\n', '\n').split('\n')) {
    if (!source.trim()) {
      open = null
      continue
    }
    const line = readLine(source)
    const rung = readRung(line)
    if (rung) {
      if (open?.kind === 'ladder') open.rungs.push(rung)
      else blocks.push((open = { kind: 'ladder', rungs: [rung] }))
      continue
    }
    if (line.kind === 'bullet' || line.kind === 'number') {
      const ordered = line.kind === 'number'
      if (open?.kind === 'list' && open.ordered === ordered) open.lines.push(line.spans)
      else blocks.push((open = { kind: 'list', ordered, lines: [line.spans] }))
      continue
    }
    if (line.kind === 'todo' || line.kind === 'done') {
      const item = { done: line.kind === 'done', spans: line.spans }
      if (open?.kind === 'todos') open.items.push(item)
      else blocks.push((open = { kind: 'todos', items: [item] }))
      continue
    }
    if (line.kind === 'divider') {
      blocks.push({ kind: 'divider' })
      open = null
      continue
    }
    const kind = line.kind === 'plain' ? 'paragraph' : line.kind
    if (open?.kind === kind && 'lines' in open && kind !== 'title' && kind !== 'heading') open.lines.push(line.spans)
    else blocks.push((open = { kind, lines: [line.spans] }))
  }
  return blocks
}

export const plain = (text: string) =>
  text
    .split('\n')
    .map((source) => {
      const { kind, marker, spans } = readLine(source)
      if (kind === 'divider') return ''
      const leads: Partial<Record<Kind, string>> = { number: marker, bullet: '• ', todo: '☐ ', done: '☑ ' }
      return (leads[kind] ?? '') + spansText(spans)
    })
    .join('\n')

const POUNDS = 2.2046226
const near = (value: number) => Math.round(value * 2) / 2

export const kilos = ({ weight, unit }: Lift) => (unit === 'kg' ? weight : weight / POUNDS)
export const loadIn = (lift: Lift, unit: Unit) =>
  lift.unit === unit ? lift.weight : near(unit === 'lb' ? lift.weight * POUNDS : lift.weight / POUNDS)
