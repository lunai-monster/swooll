import { expect, it } from 'vitest'
import { matchPrefix } from './matchPrefix'

const names = ['Agachamento', 'Água', 'Rosca', 'Supino inclinado', 'Supino reto']

it('ignores accents and case', () => {
  expect(matchPrefix(names, 'agu', 0)).toBe(1)
})

it('cycles when a letter repeats', () => {
  expect(matchPrefix(names, 's', -1)).toBe(3)
  expect(matchPrefix(names, 'ss', 3)).toBe(4)
  expect(matchPrefix(names, 's', 4)).toBe(3)
})

it('narrows as more is typed', () => {
  expect(matchPrefix(names, 'supino r', 3)).toBe(4)
  expect(matchPrefix(names, 'xyz', 0)).toBe(-1)
})
