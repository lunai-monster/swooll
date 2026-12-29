import { expect, it } from 'vitest'
import { counted, toggled } from './reactions'

it('adds, joins and takes back a reaction', () => {
  const one = toggled([], '🔥', true)
  expect(one).toEqual([{ emoji: '🔥', count: 1, mine: true }])
  expect(toggled(one, '🔥', true)).toBe(one)
  expect(toggled(one, '🔥', false)).toEqual([])
  expect(toggled([{ emoji: '🔥', count: 2, mine: false }], '🔥', true)).toEqual([{ emoji: '🔥', count: 3, mine: true }])
})

it('takes the counts from the server and keeps what is mine', () => {
  const mine = [{ emoji: '🔥', count: 1, mine: true }]
  expect(counted(mine, [{ emoji: '🔥', count: 4 }])).toEqual([{ emoji: '🔥', count: 4, mine: true }])
  expect(counted(mine, [{ emoji: '🔥', count: 3 }], { emoji: '🔥', active: false })).toEqual([{ emoji: '🔥', count: 3, mine: false }])
})
