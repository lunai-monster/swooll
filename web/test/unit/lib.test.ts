import { describe, expect, it } from 'vitest'
import { blend } from '~/components/Mosaic'
import { lastDays } from '~/lib/calendar'
import { ago, clock } from '~/lib/format'
import { matchLocale } from '~/lib/locale'
import type { Post, Workout } from '~/lib/types'
import { platesPerSide } from '~/lib/weight'
import en from '~/locales/en.json'
import es from '~/locales/es.json'
import pt from '~/locales/pt-BR.json'

const keys = (value: object, path = ''): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' ? keys(child, `${path}${key}.`) : `${path}${key}`,
  )
const holes = (value: object) => [...JSON.stringify(value).matchAll(/{{\w+}}/g)].map(String).sort()

describe('weights', () => {
  it('loads the fewest plates', () => {
    expect(platesPerSide(142.5, 'kg')).toEqual([25, 25, 10, 1.25])
    expect(platesPerSide(225, 'lb')).toEqual([55, 35])
    expect(platesPerSide(20, 'kg')).toEqual([])
    expect(platesPerSide(12, 'kg')).toEqual([])
  })
})

describe('languages', () => {
  it('follows the browser preference', () => {
    expect(matchLocale('fr-FR,pt-PT;q=0.8,en;q=0.9')).toBe('en')
    expect(matchLocale('pt-PT,en;q=0.5')).toBe('pt-BR')
    expect(matchLocale('es-419')).toBe('es')
    expect(matchLocale('ja')).toBe('en')
    expect(matchLocale(null)).toBe('en')
  })

  it('has every text in every language', () => {
    for (const other of [pt, es]) {
      expect(keys(other)).toEqual(keys(en))
      expect(holes(other)).toEqual(holes(en))
    }
  })
})

describe('time', () => {
  it('counts and describes', () => {
    expect(clock(65_000)).toBe('1:05')
    expect(clock(3_725_000)).toBe('1:02:05')
    expect(clock(-5)).toBe('0:00')
    const now = Date.parse('2026-12-29T12:00:00Z')
    expect(ago('2026-12-29T10:00:00Z', 'en', now)).toBe('2 hr. ago')
    expect(ago('2026-12-29T12:00:09Z', 'en', now)).toBe('now')
  })
})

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

it('blends posts with workouts not already shown, newest first', () => {
  const post = (id: string, created_at: string, workout: { id: string } | null = null) => ({ id, created_at, workout }) as unknown as Post
  const workout = (id: string, started_at: string) => ({ id, started_at }) as unknown as Workout
  const tiles = blend(
    [post('p1', '2026-12-29T10:00:00Z', { id: 'w1' }), post('p2', '2026-12-27T10:00:00Z')],
    [workout('w1', '2026-12-29T09:00:00Z'), workout('w2', '2026-12-28T09:00:00Z')],
  )
  expect(tiles.map((tile) => ('post' in tile ? tile.post.id : tile.workout.id))).toEqual(['p1', 'w2', 'p2'])
})
