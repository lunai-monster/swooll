import { expect, it } from 'vitest'
import { lastDays } from './days'

it('sums training by day', () => {
  const now = new Date(2026, 11, 29, 18)
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString()
  const days = lastDays(
    [
      { started_at: at(29, 7), volume_kg: 100, volume_lb: 220 },
      { started_at: at(29, 17), volume_kg: 50, volume_lb: 110 },
      { started_at: at(27, 23), volume_kg: 10, volume_lb: 22 },
      { started_at: at(1, 9), volume_kg: 999, volume_lb: 999 },
    ],
    3,
    'kg',
    now,
  )
  expect(days.map(({ total, count }) => [total, count])).toEqual([[10, 1], [0, 0], [150, 2]])
})
