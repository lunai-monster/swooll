import { inflateSync } from 'node:zlib'
import { expect, it, vi } from 'vitest'
import { renderStill } from './still.server'

const agent = vi.hoisted(() => ({ mobile: '?0' }))
vi.mock('@tanstack/react-start/server', () => ({
  getRequestHeader: (name: string) => (name === 'sec-ch-ua-mobile' ? agent.mobile : undefined),
}))

const request = { kind: 'vortex', code: 7, level: 0.9, clear: 'half bottom', at: [0.66, 0.4], frame: 'page' } as const

const read = (html: string) => {
  const png = Buffer.from(html.match(/base64,([^"]+)/)![1]!, 'base64')
  const at = png.indexOf('IDAT')
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20), rows: inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4))) }
}

it('draws a whole frame with every tone', () => {
  const { width, height, rows } = read(renderStill(request))
  expect([width, height]).toEqual([480, 300])
  expect(rows).toHaveLength(121 * 300)
  const tones = new Set([...rows].flatMap((byte) => [byte >> 6, (byte >> 4) & 3, (byte >> 2) & 3, byte & 3]))
  expect(tones.size).toBe(4)
})

it('fits phones', () => {
  agent.mobile = '?1'
  expect(read(renderStill(request))).toMatchObject({ width: 130, height: 334 })
  expect(renderStill({ ...request, frame: 'portrait' })).toBe('')
})
