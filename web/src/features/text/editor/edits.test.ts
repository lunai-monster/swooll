import { expect, it } from 'vitest'
import { continueList, type Edit, insertLift, mentionAt, toggleMark, togglePrefix } from './edits'

const at = (text: string): Edit => {
  const start = text.indexOf('[')
  const end = text.indexOf(']') - 1
  return { value: text.replace(/[[\]]/g, ''), start, end }
}
const show = (edit: Edit | null) =>
  edit && `${edit.value.slice(0, edit.start)}[${edit.value.slice(edit.start, edit.end)}]${edit.value.slice(edit.end)}`

it('turns marks on and off', () => {
  expect(show(toggleMark(at('a [bom ]dia'), '**'))).toBe('a **[bom]** dia')
  expect(show(toggleMark(at('a **[bom]** dia'), '**'))).toBe('a [bom] dia')
  expect(show(toggleMark(at('**[bom]**'), '*'))).toBe('***[bom]***')
  expect(show(toggleMark(at('[]'), '=='))).toBe('==[]==')
})

it('turns line prefixes on and off', () => {
  expect(show(togglePrefix(at('um\n[dois\ntrês]'), '- '))).toBe('um\n[- dois\n- três]')
  expect(show(togglePrefix(at('- [um]'), '- '))).toBe('um[]')
  expect(show(togglePrefix(at('- [um]'), '# '))).toBe('# um[]')
})

it('continues lists and leaves on an empty item', () => {
  expect(show(continueList(at('- um[]')))).toBe('- um\n- []')
  expect(show(continueList(at('9. um[]')))).toBe('9. um\n10. []')
  expect(show(continueList(at('- um\n- []')))).toBe('- um\n[]')
  expect(continueList(at('um[]'))).toBeNull()
})

it('inserts a lift ready to edit and finds the mention being typed', () => {
  expect(show(insertLift(at('Supino[]'), 'kg'))).toBe('Supino [100]kg x 5')
  expect(mentionAt('com @Bi', 7)).toEqual({ term: 'bi', from: 5 })
  expect(mentionAt('a@bi', 4)).toBeNull()
})
