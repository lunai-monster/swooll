import { expect, it } from 'vitest'
import type { Remark } from '~/features/floor/types'
import { isPicture, names, rowsOf } from './rows'

const say = (id: string, who: string, created_at: string, reply_to_id: string | null = null): Remark => ({
  id, circle_id: 'c', client_id: null, body: id, created_at, edited_at: null, reply_to_id, reply_to: null, reactions: [], media: [], poll: null, workout: null,
  user: { id: who, username: who, name: who, avatar_url: null },
})

it('groups what one person says in a row', () => {
  const rows = rowsOf(
    [
      say('1', 'ana', '2026-12-28T12:00:00Z'),
      say('2', 'ana', '2026-12-28T12:01:00Z'),
      say('3', 'ana', '2026-12-28T12:30:00Z'),
      say('4', 'bia', '2026-12-28T12:30:10Z'),
      say('5', 'bia', '2026-12-28T12:30:20Z', '1'),
      say('6', 'bia', '2026-12-30T12:30:20Z'),
    ],
    '3',
    'ana',
  )
  expect(rows.map(({ follows }) => follows)).toEqual([false, true, false, false, false, false])
  expect(rows.map(({ fresh }) => fresh)).toEqual([false, false, false, true, false, false])
  expect(rows.map(({ day }) => day)).toEqual([true, false, false, false, false, true])
})

it('tells pictures and mentions apart from words', () => {
  expect(isPicture('🔥💪🏽 ❤️')).toBe(true)
  expect(isPicture('100')).toBe(false)
  expect(isPicture('boa 🔥')).toBe(false)
  expect(names('oi @ana, bora', 'ana')).toBe(true)
  expect(names('oi @ana_lima', 'ana')).toBe(false)
})
