import { type Frame, FRAMES } from './scene'

export const SIZES = 'swooll_frames'
const STEP = 24
const MOST = 270_000

type Size = readonly [number, number]
export type Sizes = Partial<Record<Frame, Size>>

const isFrame = (name: string): name is Frame => Object.hasOwn(FRAMES, name)

export function readSizes(cookie: string | undefined): Sizes {
  const sizes: Sizes = {}
  for (const [, name, width, height] of (cookie ?? '').matchAll(/([a-z]+)-(\d{2,4})x(\d{2,4})/g)) {
    const size: Size = [Number(width), Number(height)]
    if (isFrame(name!) && size[0] % STEP === 0 && size[1] % STEP === 0 && (size[0] * size[1]) / 9 <= MOST) sizes[name] = size
  }
  return sizes
}

export const writeSizes = (sizes: Sizes) =>
  Object.entries(sizes)
    .map(([name, [width, height]]) => `${name}-${width}x${height}`)
    .join('_')

const seen = new Set<Frame>()

export function rememberSize(frame: Frame, width: number, height: number) {
  if (seen.has(frame) || !width || !height) return
  seen.add(frame)
  const known = document.cookie.match(new RegExp(`${SIZES}=([^;]*)`))?.[1]
  const size: Size = [Math.ceil(width / STEP) * STEP, Math.ceil(height / STEP) * STEP]
  const next = writeSizes({ ...readSizes(known), [frame]: size })
  if (next !== known) document.cookie = `${SIZES}=${next}; path=/; max-age=5184000; samesite=lax`
}
