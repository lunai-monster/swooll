import { expect, it } from 'vitest'
import { ago, clock } from './format'

it('counts and describes', () => {
  expect(clock(65_000)).toBe('1:05')
  expect(clock(3_725_000)).toBe('1:02:05')
  expect(clock(-5)).toBe('0:00')
  const now = Date.parse('2026-12-29T12:00:00Z')
  expect(ago('2026-12-29T10:00:00Z', 'en', now)).toBe('2 hr. ago')
  expect(ago('2026-12-29T12:00:09Z', 'en', now)).toBe('now')
})
