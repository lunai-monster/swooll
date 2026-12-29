import { expect, it } from 'vitest'
import { loadIn, MARKER, plain, readBlocks, readLine, readSpans, type Span } from './parse'

const raw = (span: Span): string =>
  'spans' in span ? MARKER[span.kind] + span.spans.map(raw).join('') + MARKER[span.kind] : span.text
const lift = (text: string) => {
  const span = readSpans(text).find((span) => span.kind === 'lift')
  return span && [span.lift.weight, span.lift.unit, span.lift.sets, span.lift.reps]
}

it('never loses a character', () => {
  const texts = ['a **b *c* ==d==** e', '** x ** * y *', '@ana, veja https://a.co/x?y=1. Foi 100kg x 5!', '5*5*5 = 125 ==', '- [ ] **', '#x', '****', 'a `b **c**` ~~d~~ [e](https://f.co) [g](h)', '---', '- [x] ok']
  for (const text of texts) {
    const { marker, spans } = readLine(text)
    expect(marker + spans.map(raw).join('')).toBe(text)
  }
})

it('understands lifts the way people write them', () => {
  expect(lift('100kg x 5')).toEqual([100, 'kg', null, 5])
  expect(lift('fiz 102,5 kg × 3 hoje')).toEqual([102.5, 'kg', null, 3])
  expect(lift('5x5 100kg')).toEqual([100, 'kg', 5, 5])
  expect(lift('225 lbs 3x8')).toEqual([225, 'lb', 3, 8])
  for (const text of ['10x15', '100kg', 'v100kg x 5a', '100kg x 5,5', '0kg x 5']) expect(lift(text)).toBeUndefined()
})

it('converts to the reader unit', () => {
  const [span] = readSpans('100kg x 5')
  expect(span?.kind === 'lift' && [loadIn(span.lift, 'kg'), loadIn(span.lift, 'lb')]).toEqual([100, 220.5])
})

it('leaves emails and short names alone', () => {
  expect(readSpans('oi@ana.com @ab').map(({ kind }) => kind)).toEqual(['text'])
  expect(readSpans('com @Bia_1!')[1]).toEqual({ kind: 'mention', text: '@Bia_1', username: 'bia_1' })
})

it('groups lines into blocks', () => {
  const blocks = readBlocks('# Perna\nAgachamento 100kg x 5\n110kg x 3\n\n- água\n- sono\n1. um\n> foco\nfim\nmesmo')
  expect(blocks.map(({ kind }) => kind)).toEqual(['title', 'ladder', 'list', 'list', 'quote', 'paragraph'])
  expect(blocks[1]).toMatchObject({ rungs: [{ lift: { weight: 100 } }, { lift: { weight: 110 } }] })
})

it('removes the markers', () => {
  expect(plain('## A\n---\n- [ ] b\n[x] ~~c~~ `d` [e](https://f.co)')).toBe('A\n\n☐ b\n☑ c d e')
  expect(plain('# Dia **bom**\n- com ==@ana==\n2. *vai*')).toBe('Dia bom\n• com @ana\n2. vai')
})
