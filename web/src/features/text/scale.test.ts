import { expect, it } from 'vitest'
import { scaled, scaleStep } from './scale'

it('shrinks as the text grows', () => {
  const steps = Array.from({ length: 1000 }, (_, length) => scaleStep('a'.repeat(length)))
  expect(steps).toEqual(steps.toSorted((a, b) => a - b))
  expect(new Set(steps).size).toBe(8)
})

it('counts short lines and ignores hidden markers', () => {
  expect(scaleStep('- a\n- b\n- c\n- d\n- e')).toBeGreaterThan(scaleStep('a b c d e'))
  expect(scaleStep(`**${'a'.repeat(30)}**`)).toBe(scaleStep('a'.repeat(30)))
})

it('gives every step its own size', () => {
  for (const scale of ['headline', 'caption', 'stage', 'aside'] as const) {
    const looks = [10, 50, 90, 150, 250, 400, 600, 900].map((length) => scaled('a'.repeat(length), scale))
    expect(new Set(looks).size).toBe(8)
  }
})
