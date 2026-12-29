import { MARKER, readSpans, type Span, type Style } from '../parse'

export type Glyph = { letter: string; styles: Style[]; href: string | null }
type Placed = Glyph & { start: number }

const ORDER: Style[] = ['mark', 'strike', 'bold', 'italic', 'code']
const WORD = /[\p{L}\p{N}_]/u

export function readGlyphs(text: string): Placed[] {
  const glyphs: Placed[] = []
  const add = (letters: string, start: number, styles: Style[], href: string | null) => {
    for (let index = 0; index < letters.length; index++) glyphs.push({ letter: letters.charAt(index), styles, href, start: start + index })
    return start + letters.length
  }
  const walk = (spans: Span[], from: number, styles: Style[]) => {
    let at = from
    for (const span of spans) {
      if ('spans' in span) {
        const size = MARKER[span.kind].length
        at = walk(span.spans, at + size, [...styles, span.kind]) + size
      } else if (span.kind === 'link' && span.text !== span.href) {
        add(span.label, at + 1, styles, span.href)
        at += span.text.length
      } else at = add(span.text, at, styles, null)
    }
    return at
  }
  walk(readSpans(text), 0, [])
  return glyphs
}

function write(glyphs: Glyph[]) {
  let text = ''
  const starts: number[] = []
  const letters = (from: number, to: number) => {
    for (let index = from; index < to; index++) {
      starts[index] = text.length
      text += glyphs[index]?.letter ?? ''
    }
  }
  const runs = (from: number, to: number, same: (a: Glyph, b: Glyph) => boolean, each: (first: Glyph, from: number, to: number) => void) => {
    let start = from
    for (let index = from + 1; index <= to; index++) {
      const first = glyphs[start]
      const next = glyphs[index]
      if (!first || (index < to && next && same(first, next))) continue
      each(first, start, index)
      start = index
    }
  }
  const links = (from: number, to: number) =>
    runs(from, to, (a, b) => a.href === b.href, ({ href }, start, end) => {
      const label = glyphs.slice(start, end).map(({ letter }) => letter).join('')
      const linked = href !== null && !/[[\]]/.test(label)
      if (linked) text += '['
      letters(start, end)
      if (linked) text += `](${href})`
    })
  const styled = (from: number, to: number, level: number) => {
    const style = ORDER[level]
    if (!style) return links(from, to)
    runs(from, to, (a, b) => a.styles.includes(style) === b.styles.includes(style), (first, start, end) => {
      let [a, b] = [start, end]
      if (!first.styles.includes(style)) return styled(a, b, level + 1)
      while (a < b && !glyphs[a]?.letter.trim()) a++
      while (b > a && !glyphs[b - 1]?.letter.trim()) b--
      styled(start, a, level + 1)
      if (a < b) {
        text += MARKER[style]
        if (style === 'code') letters(a, b)
        else styled(a, b, level + 1)
        text += MARKER[style]
      }
      styled(b, end, level + 1)
    })
  }
  styled(0, glyphs.length, 0)
  return { text, starts }
}

const isWord = (glyph: Glyph | undefined) => glyph !== undefined && WORD.test(glyph.letter)

export function wordAround(glyphs: Glyph[], from: number, to: number): [number, number] {
  let [a, b] = [from, to]
  while (isWord(glyphs[a]) && isWord(glyphs[a - 1])) a--
  while (isWord(glyphs[b - 1]) && isWord(glyphs[b])) b++
  return [a, b]
}

function wholeItalics(glyphs: Glyph[]): Glyph[] {
  const next = [...glyphs]
  const spread = (index: number, from: number) => {
    const glyph = next[index]
    if (!glyph || !isWord(glyph) || !isWord(next[from]) || glyph.styles.includes('italic')) return
    if (next[from]?.styles.includes('italic')) next[index] = { ...glyph, styles: [...glyph.styles, 'italic'] }
  }
  for (let index = 1; index < next.length; index++) spread(index, index - 1)
  for (let index = next.length - 2; index >= 0; index--) spread(index, index + 1)
  return next
}

function calmItalics(glyphs: Glyph[]): Glyph[] {
  const next: Glyph[] = []
  let from = 0
  for (let index = 0; index <= glyphs.length; index++) {
    if (index < glyphs.length && glyphs[index]?.letter.trim()) continue
    const chunk = glyphs.slice(from, index)
    const mixed = new Set(chunk.map(({ styles }) => `${styles.includes('italic')}${styles.includes('bold')}`)).size > 1
    next.push(...(mixed ? chunk.map((glyph) => ({ ...glyph, styles: glyph.styles.filter((style) => style !== 'italic') })) : chunk))
    next.push(...glyphs.slice(index, index + 1))
    from = index + 1
  }
  return next
}

export function writeGlyphs(glyphs: Glyph[]) {
  const clean = glyphs.some(({ styles }) => styles.includes('italic')) ? wholeItalics(glyphs) : glyphs
  const written = write(clean)
  return readGlyphs(written.text).length > glyphs.length ? write(calmItalics(clean)) : written
}

export const indexAt = (glyphs: Placed[], at: number) => glyphs.filter(({ start }) => start < at).length

export function stylesAt(text: string, at: number): Style[] {
  const glyphs = readGlyphs(text)
  return (glyphs.find(({ start }) => start + 1 === at) ?? glyphs.find(({ start }) => start === at))?.styles ?? []
}
