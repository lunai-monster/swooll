import { expect, it } from 'vitest'
import { bundlesOf } from './bundles'
import type { Notification } from './types'

const from = (id: string, given: Partial<Notification>): Notification => ({
  id,
  kind: 'respect',
  post_id: 'post',
  circle_id: null,
  remark_id: null,
  read_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  actor: { id, username: id, name: id, avatar_url: null },
  ...given,
})

it('joins people who did the same thing to the same post', () => {
  const bundles = bundlesOf([from('a', {}), from('b', {}), from('c', { post_id: 'other' }), from('d', { kind: 'comment' })])
  expect(bundles.map(({ actors }) => actors.map(({ id }) => id))).toEqual([['a', 'b'], ['c'], ['d']])
})

it('names a person once and keeps new apart from seen', () => {
  const [first] = [from('a', { read_at: null })]
  const again = from('z', { read_at: null, actor: first!.actor })
  const bundles = bundlesOf([first!, again, from('b', {})])
  expect(bundles.map(({ fresh, actors }) => [fresh, actors.length])).toEqual([[true, 1], [false, 1]])
})
