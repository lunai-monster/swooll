import { getRequestHeader } from '@tanstack/react-start/server'
import { compose, KINDS } from './field'
import { gravitySteps } from './gravity.server'
import { encodePng } from './png.server'
import { CELL, FRAMES, gravityOf, PHOTOS, type Spot, type StillRequest } from './scene'
import { BAYER, BRIGHT, NIGHT, NOVA } from './tones'

const LIMIT = 600
const cache = new Map<string, string>()

const isPhone = () => getRequestHeader('sec-ch-ua-mobile') === '?1' || /Mobi/.test(getRequestHeader('user-agent') ?? '')

function patternSteps(width: number, height: number, { kind, code, level, clear, at }: StillRequest) {
  const field = compose(kind ?? KINDS[code % KINDS.length]!, width, height, code, level, clear, at)
  return Uint8Array.from(field.base, (base, i) => {
    const value = base + field.gain[i]! * Math.sin(field.phase[i]!)
    const threshold = (BAYER[(((i / width) & 7) << 3) + ((i % width) & 7)]! + 0.5) / 64
    return Math.max(0, Math.min(3, Math.floor(value * 3 + threshold)))
  })
}

const image = (src: string, style: string) => `<img alt="" src="${src}" style="${style}">`

function draw(request: StillRequest, [across, down]: Spot) {
  const width = Math.ceil(across / CELL)
  const height = Math.ceil(down / CELL)
  const { code, clear, level, at, kind, nova, bright } = request
  const gravity = gravityOf(code, clear, height > width, at)
  const vortex = kind === 'vortex'
  const steps = vortex ? gravitySteps(width, height, { ...gravity, mass: Math.min(1.1, level), clear }) : patternSteps(width, height, request)
  const png = encodePng(steps, width, height, vortex ? (nova ? NOVA : NIGHT) : bright ? BRIGHT : NIGHT)
  const [x, y] = (vortex ? gravity.center : (at ?? [0.5, 0.5])).map((part) => `${part * 100}%`)
  const style = vortex && height > width ? `height:auto;top:${y};translate:0 -${y}` : `object-position:${x} ${y}`
  return image(`data:image/png;base64,${png.toString('base64')}`, style)
}

export function renderStill({ frame = 'tile', photo, focus = '50% 50%', ...request }: StillRequest) {
  const shape = isPhone() ? 'slim' : 'wide'
  if (photo) {
    const src = PHOTOS[photo][shape]
    return src ? image(src, `object-position:${focus}`) : ''
  }
  const size = FRAMES[frame][shape]
  if (!size) return ''
  const scene = { ...request, level: Math.round(request.level * 50) / 50 }
  const key = JSON.stringify([size, scene])
  const known = cache.get(key)
  const drawn = known ?? draw(scene, size)
  cache.delete(key)
  cache.set(key, drawn)
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value!)
  return drawn
}
