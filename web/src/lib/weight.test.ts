import { expect, it } from 'vitest'
import { platesPerSide } from './weight'

it('loads the fewest plates', () => {
  expect(platesPerSide(142.5, 'kg')).toEqual([25, 25, 10, 1.25])
  expect(platesPerSide(225, 'lb')).toEqual([55, 35])
  expect(platesPerSide(20, 'kg')).toEqual([])
  expect(platesPerSide(12, 'kg')).toEqual([])
})
