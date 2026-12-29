import { expect, it } from 'vitest'
import {
  eraseStart,
  insertDivider,
  insertLift,
  queryAt,
  readDoc,
  replace,
  slice,
  split,
  type State,
  toggleKind,
  toggleStyle,
  writeDoc,
} from './doc'

const state = (text: string): State => {
  const doc = readDoc(text.replace(/[‹›]/g, ''))
  const lines = readDoc(text)
  const find = (mark: string) => {
    const block = lines.findIndex((line) => line.text.includes(mark))
    return { block, at: (lines[block]?.text.replace(mark === '›' ? '‹' : '', '') ?? '').indexOf(mark) }
  }
  const from = find('‹')
  return { doc, from, to: text.includes('›') ? find('›') : from }
}
const show = ({ doc, from, to }: State) => {
  const marked = doc.map((block, index) => {
    let { text } = block
    const collapsed = from.block === to.block && from.at === to.at
    if (index === to.block && !collapsed) text = `${text.slice(0, to.at)}›${text.slice(to.at)}`
    if (index === from.block) text = `${text.slice(0, from.at)}‹${text.slice(from.at)}`
    return { ...block, text }
  })
  return writeDoc(marked)
}
const type = (text: string, start = '‹') => [...text].reduce((now, letter) => (letter === '\n' ? split(now) : replace(now, letter)), state(start))

it('keeps markdown intact', () => {
  const text = '# A\n## B\n> c\n- d\n- [ ] e\n- [x] f\n1. g\n2. h\n---\n\n**i**'
  expect(writeDoc(readDoc(text))).toBe(text)
})

it('turns typed shortcuts into blocks', () => {
  expect(type('# Perna').doc).toEqual([{ kind: 'title', text: 'Perna' }])
  expect(type('- [ ] água\nsono').doc.map(({ kind }) => kind)).toEqual(['todo', 'todo'])
  expect(show(type('[] a\n\nfim'))).toBe('- [ ] a\nfim‹')
  expect(show(type('1. a\nb'))).toBe('1. a\n2. b‹')
  expect(show(type('1. a\n2. b\n3. c'))).toBe('1. a\n2. b\n3. c‹')
  expect(show(type('- a\n- b'))).toBe('- a\n- b‹')
  expect(show(type('---oi'))).toBe('---\noi‹')
  expect(type('5 - 3').doc[0]?.kind).toBe('plain')
})

it('splits and joins blocks', () => {
  expect(show(split(state('# Dia ‹bom')))).toBe('# Dia \n‹bom')
  expect(show(split(state('- [x] a‹')))).toBe('- [x] a\n- [ ] ‹')
  expect(show(eraseStart(state('a\n- ‹b')))).toBe('a\n‹b')
  expect(show(eraseStart(state('a\n‹b')))).toBe('a‹b')
  expect(show(eraseStart(state('a\n---\n‹b')))).toBe('a\n‹b')
})

it('replaces across blocks and pastes markdown', () => {
  expect(show(replace(state('# a‹b\nc\n- d›e'), 'X'))).toBe('# aX‹e')
  expect(show(replace(state('‹'), '# T\n- um\n- dois'))).toBe('# T\n- um\n- dois‹')
  expect(slice(state('# ‹a\n- b\nc›d'))).toBe('# a\n- b\nc')
})

it('toggles styles and kinds', () => {
  expect(show(toggleStyle(state('a ‹bom ›dia'), 'bold'))).toBe('a **‹bom›** dia')
  expect(show(toggleStyle(state('a **‹bom›** dia'), 'bold'))).toBe('a ‹bom› dia')
  expect(show(toggleStyle(state('**‹bom›**'), 'italic'))).toBe('***‹bom›***')
  expect(show(toggleKind(state('‹a\n- b›'), 'bullet'))).toBe('- ‹a\n- b›')
  expect(show(toggleKind(state('- ‹a\n- b›'), 'bullet'))).toBe('‹a\nb›')
})

it('finds what the menu should show and inserts from it', () => {
  expect(queryAt(state('oi /tí‹'))).toMatchObject({ kind: 'slash', term: 'tí', from: { block: 0, at: 3 } })
  expect(queryAt(state('com @Bi‹'))).toMatchObject({ kind: 'mention', term: 'bi', from: { at: 4 } })
  expect([queryAt(state('10/2‹')), queryAt(state('a@bi‹'))]).toEqual([null, null])
  expect(show(insertLift(state('Supino‹'), 'kg'))).toBe('Supino ‹100›kg x 5')
  expect(show(insertDivider(state('a‹')))).toBe('a\n---\n‹')
})
