import { expect, it } from 'vitest'
import { innerPath } from './innerPath'

it('keeps paths of this site', () => {
  expect(innerPath('/messages/1?a=b#c')).toBe('/messages/1?a=b#c')
})

it.each(['//evil.com', '/\\evil.com', '/\t/evil.com', '/.//evil.com', 'https://evil.com', 'javascript:alert(1)', '', 7, undefined])(
  'refuses %j',
  (value) => {
    expect(innerPath(value)).toBeUndefined()
  },
)
