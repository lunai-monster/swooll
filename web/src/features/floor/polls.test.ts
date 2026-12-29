import { expect, it } from 'vitest'
import { choicesOf, sharesOf, voted } from './polls'

const poll = { choices: ['A', 'B'], counts: [1, 2], mine: 1 }

it('moves a vote instead of adding another', () => {
  expect(voted(poll, 0)).toEqual({ choices: ['A', 'B'], counts: [2, 1], mine: 0 })
  expect(voted(poll, null).counts).toEqual([1, 1])
  expect(voted({ ...poll, mine: null }, 0).counts).toEqual([2, 2])
})

it('shares votes and survives an empty poll', () => {
  expect(sharesOf({ ...poll, counts: [1, 3] })).toEqual({ total: 4, shares: [0.25, 0.75] })
  expect(sharesOf({ ...poll, counts: [0, 0] }).shares).toEqual([0, 0])
})

it('keeps only distinct written choices', () => {
  expect(choicesOf([' A ', '', 'B', 'A'])).toEqual(['A', 'B'])
})
