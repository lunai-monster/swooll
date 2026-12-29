import { useEffect, useLayoutEffect, useRef } from 'react'
import { hash } from '~/lib/hash'
import { compose, type Field, type Kind, KINDS } from './field'
import { develop } from './photo'
import type { Frame, Photo } from './scene'
import { rememberSize } from './sizes'
import { adopt, type Grid, gridOf, replaceStill, Still } from './Still'
import { BAYER, BRIGHT, NIGHT } from './tones'

export type Props = {
  src?: string
  still?: Photo
  frame?: Frame
  focus?: string
  kind?: Kind
  seed?: string
  level?: number
  clear?: string
  at?: readonly [number, number]
  bright?: boolean
  pulse?: number
  nova?: boolean
  className?: string
}

const PERIOD = { vortex: 620, ridge: 780, ripple: 520, rays: 480, photo: 700 }

export function Pattern({
  src,
  still,
  frame: size,
  focus = '50% 50%',
  kind,
  seed = '',
  level = 0.5,
  clear = '',
  at,
  bright = false,
  className = '',
}: Omit<Props, 'pulse' | 'nova'>) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const wanted = useRef(level)
  const wake = useRef(() => {})
  const grid = useRef<Grid | null>(null)
  const [ax, ay] = at ?? []

  useLayoutEffect(() => {
    const frameBox = box.current!
    const zone = frameBox.parentElement!
    const target = canvas.current!
    const context = target.getContext('2d')!
    const cell = src ? 2 : 3
    const code = hash(seed)
    const shape = kind ?? KINDS[code % KINDS.length]!
    const tones = bright ? BRIGHT : NIGHT
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const place = ax === undefined || ay === undefined ? undefined : ([ax, ay] as const)
    let image: HTMLImageElement | null = null
    let photo: Float32Array | null = null
    let field: Field | null = null
    let pixels: ImageData | null = null
    let shown = wanted.current
    let visible = false
    let frame = 0
    let last = 0
    let clock = 0
    grid.current ??= gridOf(target)
    let pointer: { x: number; y: number } | null = null
    let warmth = 0

    const paint = () => {
      if (!pixels || (src ? !photo : !field)) return
      const { width, height, data } = pixels
      const force = Math.min(1, clock)
      const swell = src || shape !== 'ridge' ? 0 : height * 0.085 * force
      for (let i = 0; i < width * height; i++) {
        const x = i % width
        const y = (i / width) | 0
        let value: number
        if (photo) {
          value = photo[i]!
          if (value > 0.03) value += 0.13 * force * Math.sin(x * 0.034 + y * 0.018 - clock)
        } else {
          const rise = swell ? Math.round(swell * Math.sin((x / width) * 7 - clock)) : 0
          const from = Math.max(0, Math.min(height - 1, y + rise)) * width + x
          value = field!.base[from]! + field!.gain[from]! * Math.sin(field!.phase[from]! - clock * 1.6)
        }
        if (pointer && warmth > 0.01) {
          const dx = x - pointer.x
          const dy = y - pointer.y
          const near = dx * dx + dy * dy
          if (near < 2600) value += warmth * 0.55 * Math.exp(-near / 420)
        }
        const step = Math.max(0, Math.min(3, Math.floor(value * 3 + (BAYER[(y & 7) * 8 + (x & 7)]! + 0.5) / 64)))
        const tone = tones[step]!
        data[i * 4] = tone[0]
        data[i * 4 + 1] = tone[1]
        data[i * 4 + 2] = tone[2]
        data[i * 4 + 3] = 255
      }
      context.putImageData(pixels, 0, 0)
      replaceStill(target)
    }

    const build = () => {
      if (!pixels) return
      const { width, height } = pixels
      if (image) photo = develop(image, width, height, focus, clear)
      if (!src) field = compose(shape, width, height, code, shown, clear, place)
    }

    const fit = () => {
      if (size) rememberSize(size, frameBox.clientWidth, frameBox.clientHeight)
      if (grid.current) {
        const { columns, rows } = grid.current
        if (target.width !== columns) adopt(target, grid.current)
        pixels ??= context.createImageData(columns, rows)
        build()
        return paint()
      }
      const columns = Math.ceil(frameBox.clientWidth / cell)
      const rows = Math.ceil(frameBox.clientHeight / cell)
      if (!columns || !rows) return
      target.width = columns
      target.height = rows
      target.style.width = `${columns * cell}px`
      target.style.height = `${rows * cell}px`
      pixels = context.createImageData(columns, rows)
      build()
      paint()
    }

    const loop = (now: number) => {
      frame = 0
      const growing = Math.abs(wanted.current - shown) > 0.004
      if (now - last > 66) {
        if (last && !calm) clock += Math.min(250, now - last) / PERIOD[src ? 'photo' : shape]
        last = now
        if (growing) {
          shown = calm ? wanted.current : shown + (wanted.current - shown) * 0.22
          build()
        }
        warmth += ((pointer && zone.matches(':hover') ? 1 : 0) - warmth) * 0.25
        paint()
      }
      if (visible && (!calm || growing || warmth > 0.01)) frame = requestAnimationFrame(loop)
    }
    const start = () => {
      if (visible && !frame) frame = requestAnimationFrame(loop)
    }
    wake.current = start

    const follow = (event: PointerEvent) => {
      if (calm || event.pointerType !== 'mouse') return
      const area = target.getBoundingClientRect()
      const scale = target.width / area.width
      pointer = { x: (event.clientX - area.left) * scale, y: (event.clientY - area.top) * scale }
      warmth = Math.max(warmth, 0.02)
      start()
    }
    zone.addEventListener('pointermove', follow)
    const resize = new ResizeObserver(fit)
    fit()
    resize.observe(frameBox)
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting
      start()
    })
    sight.observe(frameBox)
    let gone = false
    if (src) {
      const loading = new Image()
      loading.src = src
      loading.decode().then(
        () => {
          if (gone) return
          image = loading
          fit()
        },
        () => {},
      )
    }
    return () => {
      gone = true
      wake.current = () => {}
      zone.removeEventListener('pointermove', follow)
      resize.disconnect()
      sight.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [src, focus, kind, seed, clear, ax, ay, bright, size])

  useEffect(() => {
    wanted.current = level
    wake.current()
  }, [level])

  return (
    <div ref={box} aria-hidden="true" className={`@container-size overflow-hidden ${bright ? 'bg-volt' : 'bg-page'} ${className}`}>
      <Still kind={kind} code={hash(seed)} level={level} clear={clear} at={at} bright={bright} frame={size} photo={still} focus={focus} />
      <canvas ref={canvas} width={1} height={1} className="absolute top-0 left-0 max-w-none [image-rendering:pixelated]" />
    </div>
  )
}
