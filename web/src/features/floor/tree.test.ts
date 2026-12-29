import { expect, it } from 'vitest'
import { grow, keyword } from './tree'
import type { Circle } from './types'

const circle = (id: string, activity_id: string, parent_id: string | null = null): Circle => ({
  id, activity_id, parent_id, title: id, topic: 'chat', pinned: false, home: false, last_remark: null, x: 0, y: 0, remarks_count: 0, heat: 0, last_read_id: null, created_at: '', user: null, origin: null,
})

it('looks for the word that says the most', () => {
  expect(keyword('Como é o agachamento de vocês?')).toBe('agachamento')
  expect(keyword('oi, a b')).toBe('')
})

it('keeps branches under their circle and lifts the liveliest family', () => {
  const list = grow([circle('a', '1'), circle('b', '5'), circle('child', '9', 'a'), circle('lost', '3', 'gone')])
  expect(list.map(({ circle, depth }) => [circle.id, depth])).toEqual([['a', 0], ['child', 1], ['b', 0], ['lost', 0]])
})
