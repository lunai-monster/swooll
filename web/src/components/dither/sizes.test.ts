import { expect, it } from 'vitest'
import { readSizes, writeSizes } from './sizes'

it('survives a round trip', () => {
  const sizes = { page: [1920, 960], tile: [336, 336] } as const
  expect(readSizes(writeSizes(sizes))).toEqual(sizes)
})

it('ignores strange values', () => {
  expect(readSizes('page-9984x9984_tile-337x336_other-240x240_constructor-240x240')).toEqual({})
  expect(readSizes(undefined)).toEqual({})
})
