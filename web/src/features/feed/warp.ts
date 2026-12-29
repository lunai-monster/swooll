import { drawGravity } from '~/components/dither/blackHole'
import type { FeedStyle } from '~/features/session/session.functions'
import { yieldToClicks } from '~/lib/transitions/yield'

const FINE = 4
const COARSE = 7
const PACE = 30
const RELEASE = 600
const END = 1420
const PIECES = 'main article, main aside > *, main [data-piece], main .feed > li'
const SPARKS = ['#3cc3ff', '#e6f4ff', '#2048e8']
type Piece = { name: string; dx: number; dy: number; rank: number }
let busy = false
const wait = (time: number) => new Promise<void>((done) => setTimeout(done, time))

function gather(prefix: string): Piece[] {
  const middle = { x: innerWidth / 2, y: innerHeight / 2 }
  return [...document.querySelectorAll<HTMLElement>(PIECES)]
    .map((element) => ({ element, area: element.getBoundingClientRect() }))
    .filter(({ area }) => area.width > 0 && area.bottom > 0 && area.top < innerHeight - 1 && area.right > 0 && area.left < innerWidth)
    .slice(0, 16)
    .map(({ element, area }, index) => {
      const name = `${prefix}-${index}`
      element.dataset.warpPiece = ''
      element.style.setProperty('--warp', name)
      const top = Math.max(0, area.top)
      const bottom = Math.min(innerHeight, area.bottom)
      return {
        name,
        dx: middle.x - (area.left + area.width / 2),
        dy: middle.y - (area.top + area.height / 2),
        rank: Math.hypot(middle.x - (area.left + area.width / 2), middle.y - (top + bottom) / 2),
      }
    })
    .sort((a, b) => a.rank - b.rank)
}

function release() {
  for (const element of document.querySelectorAll<HTMLElement>('[data-warp-piece]')) {
    delete element.dataset.warpPiece
    element.style.removeProperty('--warp')
  }
}

const smooth = (value: number) => {
  const part = Math.max(0, Math.min(1, value))
  return part * part * (3 - 2 * part)
}

function singularity() {
  const canvas = document.createElement('canvas')
  canvas.className = 'singularity'
  canvas.setAttribute('aria-hidden', 'true')
  const context = canvas.getContext('2d')!
  const size = (cell: number) => {
    canvas.width = Math.ceil(innerWidth / cell)
    canvas.height = Math.ceil(innerHeight / cell)
  }
  const probe = () => {
    const begun = performance.now()
    drawGravity(context, { center: [0.5, 0.5], look: [0, 0], time: 40, mass: 0.15, roll: -0.35, tilt: 0.24, pulse: -1, nova: 0, clear: '' })
    context.getImageData(0, 0, 1, 1)
    return performance.now() - begun
  }
  size(FINE)
  if (probe() > 9 && probe() > 9) size(COARSE)
  const { width, height } = canvas
  const reach = Math.hypot(width, height) / 2
  const dust = Array.from({ length: 170 }, (_, index) => ({
    angle: Math.random() * Math.PI * 2,
    far: reach * (0.35 + Math.random() * 0.75),
    delay: Math.random() * 0.35,
    speed: 0.7 + Math.random() * 0.6,
    size: index % 5 === 0 ? 2 : 1,
    color: SPARKS[index % SPARKS.length]!,
  }))
  let frame = 0
  let begun = 0
  let last = -PACE
  const paint = (now: number) => {
    begun ||= now
    const passed = now - begun
    if (passed < END) frame = requestAnimationFrame(paint)
    if (now - last < PACE) return
    last = now
    const fall = passed / RELEASE
    const burst = (passed - RELEASE) / (END - RELEASE)
    const drawn = drawGravity(context, {
      center: [0.5, 0.5],
      look: [0, 0],
      time: 40 + passed / 260,
      mass: 0.15 + 0.95 * smooth(fall),
      roll: -0.35 + (passed / END) * 0.7,
      tilt: 0.24,
      pulse: burst > 0 ? 0.35 + burst * 1.5 : -1,
      nova: 0,
      clear: '',
    })
    if (!drawn) context.clearRect(0, 0, width, height)
    for (const speck of dust) {
      const inward = Math.max(0, Math.min(1, (fall - speck.delay) / (1 - speck.delay)))
      if (inward === 0 || (inward === 1 && burst <= 0)) continue
      const out = burst > 0 ? 1 - (1 - Math.min(1, burst * speck.speed * 1.3)) ** 3 : 0
      const far = burst > 0 ? out * reach * 1.15 : speck.far * (1 - inward ** 2)
      if (burst <= 0 && far < height * 0.17) continue
      const angle = speck.angle + (burst > 0 ? 3.4 + out * 0.5 : inward ** 2 * 3.4)
      context.fillStyle = speck.color
      const tail = burst > 0 ? 3 : 4
      for (let step = 0; step < tail; step++) {
        const back = burst > 0 ? far - step * 2 : far + step * 1.5
        const turn = angle - step * 0.018
        context.fillRect(Math.round(width / 2 + Math.cos(turn) * back), Math.round(height / 2 + Math.sin(turn) * back), speck.size, speck.size)
      }
    }
  }
  return {
    canvas,
    start: () => {
      frame = requestAnimationFrame(paint)
    },
    stop: () => {
      cancelAnimationFrame(frame)
      canvas.remove()
    },
  }
}

const play = (part: string, name: string, frames: Keyframe[], options: KeyframeAnimationOptions) =>
  document.documentElement.animate(frames, { fill: 'both', ...options, pseudoElement: `::view-transition-${part}(${name})` })

function swallow({ name, dx, dy }: Piece, index: number) {
  play(
    'image-pair',
    name,
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx * 0.45 - dy * 0.22}px, ${dy * 0.45 + dx * 0.22}px) rotate(38deg) scale(0.5, 0.36)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${dx}px, ${dy}px) rotate(150deg) scale(0.02)`, opacity: 0 },
    ],
    { duration: 470, delay: Math.min(170, index * 26), easing: 'cubic-bezier(0.55, 0, 0.85, 0.5)' },
  )
}

function emerge(style: FeedStyle, { name, dx, dy }: Piece, index: number) {
  const delay = RELEASE + Math.min(260, index * 42)
  if (style === 'stage')
    return play(
      'image-pair',
      name,
      [
        { transform: 'scale(0.04) rotate(-14deg)', opacity: 0, easing: 'linear' },
        { transform: 'scale(0.3) rotate(-8deg)', opacity: 1, offset: 0.2, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 860, delay: RELEASE - 40 },
    )
  const middle =
    style === 'line'
      ? { transform: `translate(${dx * 0.7}px, ${dy * 0.5}px) scale(0.1, 1.25)`, opacity: 1, offset: 0.24 }
      : { transform: `translate(${dx * 0.42 + dy * 0.16}px, ${dy * 0.42 - dx * 0.16}px) rotate(-24deg) scale(0.46)`, opacity: 1, offset: 0.24 }
  const first = { transform: `translate(${dx}px, ${dy}px) rotate(${style === 'line' ? 0 : -110}deg) scale(0.02)`, opacity: 0, easing: 'linear' }
  return play('image-pair', name, [first, { ...middle, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }, { transform: 'none', opacity: 1 }], {
    duration: 860,
    delay,
  })
}

async function arrived(style: FeedStyle) {
  for (let tries = 0; tries < 90 && !document.querySelector(`[data-feed=${style}]`); tries++) await wait(16)
  await wait(40)
  const images = [...document.querySelectorAll<HTMLImageElement>('main img')].filter(
    (image) => image.getBoundingClientRect().top < innerHeight,
  )
  await Promise.race([Promise.allSettled(images.map((image) => image.decode())), wait(300)])
}

export async function warp(style: FeedStyle, change: () => void) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (busy || calm || !document.startViewTransition || !document.querySelector('[data-feed]')) return change()
  busy = true
  const root = document.documentElement
  root.dataset.warp = style
  const old = gather('fall')
  const hole = singularity()
  let fresh: Piece[] = []
  const transition = document.startViewTransition(async () => {
    release()
    change()
    await arrived(style)
    fresh = gather('rise')
    document.body.append(hole.canvas)
  })
  yieldToClicks(transition)
  try {
    await transition.ready
    hole.start()
    play('image-pair', 'singularity', [{ opacity: 0 }, { opacity: 1 }], { duration: 160 })
    play('new', 'singularity', [
        { transform: 'none', opacity: 1, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
        { transform: 'scale(2.4)', opacity: 1, offset: 0.6, easing: 'linear' },
        { transform: 'scale(3.6)', opacity: 0 },
      ],
      { duration: 460, delay: RELEASE - 60 },
    )
    play('old', 'root', [{ opacity: 1 }, { opacity: 0 }], { duration: 260 })
    play('new', 'root', [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: RELEASE })
    old.forEach(swallow)
    fresh.forEach((piece, index) => emerge(style, piece, index))
    await transition.finished
  } catch {
    await transition.updateCallbackDone.catch(() => {})
  } finally {
    hole.stop()
    release()
    delete root.dataset.warp
    busy = false
  }
}
