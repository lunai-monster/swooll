import { useEffect, useRef } from 'react'
import { Gravity } from './Gravity'

const NIGHT = [
  [6, 10, 28],
  [32, 72, 232],
  [60, 195, 255],
  [240, 250, 255],
] as const
const BRIGHT = [
  [32, 72, 232],
  [22, 50, 190],
  [60, 195, 255],
  [240, 250, 255],
] as const
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]
const SPREAD = [
  [1, 0],
  [2, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [0, 2],
] as const
const KINDS = ['vortex', 'ridge', 'ripple', 'rays'] as const

export type Kind = (typeof KINDS)[number]
type Props = {
  src?: string
  focus?: string
  kind?: Kind
  seed?: string
  level?: number
  clear?: string
  at?: readonly [number, number]
  bright?: boolean
  moving?: boolean
  pulse?: number
  nova?: boolean
  name?: string
  className?: string
}

const linear = (channel: number) => (channel / 255) ** 2.2
const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
const LIGHT = NIGHT.map(([r, g, b]) => luminance(r, g, b))
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value))

export const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7)

function edge(clear: string, x: number, y: number, tall: boolean) {
  let value = 1
  if (clear.includes('half')) value *= tall ? smooth((0.4 - y) * 4) * smooth((x + y - 0.24) * 2.2) : smooth((x - 0.34) * 2.6)
  if (clear.includes('bottom')) value *= smooth((0.9 - y) * 1.9)
  if (clear.includes('top')) value *= smooth(y * 5 + 0.15)
  if (clear.includes('left')) value *= smooth((x - 0.04) * 2.4)
  if (clear.includes('right')) value *= smooth((0.96 - x) * 2.4)
  return value
}

function develop(image: HTMLImageElement, columns: number, rows: number, focus: string, clear: string) {
  const [fx = 50, fy = 50] = focus.split(' ').map(Number.parseFloat)
  const scale = Math.max(columns / image.naturalWidth, rows / image.naturalHeight)
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  const buffer = document.createElement('canvas')
  buffer.width = columns
  buffer.height = rows
  const context = buffer.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, ((columns - width) * fx) / 100, ((rows - height) * fy) / 100, width, height)
  const { data } = context.getImageData(0, 0, columns, rows)
  const light = new Float32Array(columns * rows)
  const fade = innerWidth < 768 ? clear.replace('left', '') : clear
  for (let i = 0; i < light.length; i++) {
    light[i] =
      luminance(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!) *
      edge(fade, (i % columns) / columns, Math.floor(i / columns) / rows, rows > columns)
  }
  const steps = new Float32Array(light.length)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x
      let step = 0
      for (let tone = 1; tone < LIGHT.length; tone++) {
        if (Math.abs(LIGHT[tone]! - light[i]!) < Math.abs(LIGHT[step]! - light[i]!)) step = tone
      }
      steps[i] = step / 3
      const share = (light[i]! - LIGHT[step]!) / 8
      for (const [dx, dy] of SPREAD) {
        if (x + dx >= 0 && x + dx < columns && y + dy < rows) light[i + dy * columns + dx]! += share
      }
    }
  }
  return steps
}

type Field = { base: Float32Array; gain: Float32Array; phase: Float32Array }

function compose(kind: Kind, columns: number, rows: number, code: number, level: number, clear: string, at?: readonly [number, number]): Field {
  const size = columns * rows
  const field = { base: new Float32Array(size), gain: new Float32Array(size), phase: new Float32Array(size) }
  const spin = code % 2 ? 1 : -1
  const tall = rows > columns
  const [cx, cy] = tall && clear.includes('half') ? [0.72, 0.17] : at ?? [0.55 + ((code >> 3) % 24) / 100, 0.28 + ((code >> 8) % 16) / 100]
  const unit = Math.min(columns, rows)
  const reach = 0.1 + clamp(level) * 0.22
  const shift = (code % 628) / 100
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x
      const dx = (x - cx * columns) / unit
      const dy = (y - cy * rows) / unit
      const r = Math.hypot(dx, dy) + 0.004
      let base: number
      let gain: number
      let phase: number
      if (kind === 'vortex') {
        const far = 0.42 * Math.exp(-r / (reach * 2.6))
        base = 1.35 * Math.exp(-r / reach) + far * 0.55
        gain = far
        phase = 2 * Math.atan2(dy, dx) + spin * 7 * Math.log(r)
      } else if (kind === 'ripple') {
        base = 1.2 * Math.exp(-r / (reach * 0.8))
        gain = 0.75 * Math.exp(-r / (reach * 2.4))
        phase = r * 34
      } else if (kind === 'rays') {
        base = 1.3 * Math.exp(-r / (reach * 0.9)) + 0.2 * Math.exp(-r)
        gain = 0.6 * Math.exp(-r / (reach * 4))
        phase = 9 * Math.atan2(dy, dx) + spin * r * 3 + shift
      } else {
        const across = x / columns
        const crest =
          (tall ? 0.4 : 0.62) - level * 0.25 + 0.13 * Math.sin(across * 5 + shift) + 0.06 * Math.sin(across * 13 + shift * 2) + 0.02 * Math.sin(across * 31)
        const depth = y / rows - crest
        base = depth > 0 ? 0.92 * Math.exp(-depth * 4.2) : 0.75 * Math.exp(depth * 13)
        gain = depth > 0 ? 0.24 * Math.exp(-depth * 2) : 0.12 * Math.exp(depth * 9)
        phase = across * 16 * spin + depth * 26
      }
      const keep =
        edge(clear, x / columns, y / rows, tall) *
        (tall && kind === 'ridge' ? smooth((x / columns - 0.4) * 2.2) * smooth((0.52 - y / rows) * 4) : 1)
      field.base[i] = base * keep
      field.gain[i] = gain * keep
      field.phase[i] = phase
    }
  }
  return field
}

export function Dither({ pulse, nova, ...props }: Props) {
  if (props.kind !== 'vortex') return <Pattern {...props} />
  const { seed = '', level = 0.5, clear = '', at, moving = false, name, className = '' } = props
  return (
    <Gravity
      code={hash(seed)}
      level={level}
      clear={clear}
      at={at}
      moving={moving}
      pulse={pulse}
      nova={nova}
      name={name}
      className={className}
      fallback={<Pattern {...props} />}
    />
  )
}

function Pattern({
  src,
  focus = '50% 50%',
  kind,
  seed = '',
  level = 0.5,
  clear = '',
  at,
  bright = false,
  moving = false,
  name,
  className = '',
}: Omit<Props, 'pulse' | 'nova'>) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const wanted = useRef(level)
  const wake = useRef(() => {})
  const [ax, ay] = at ?? []

  useEffect(() => {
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
    let pointer: { x: number; y: number } | null = null
    let warmth = 0

    const paint = () => {
      if (!pixels || (src ? !photo : !field)) return
      const { width, height, data } = pixels
      const time = calm ? 0 : last / 900
      for (let i = 0; i < width * height; i++) {
        const x = i % width
        const y = (i / width) | 0
        let value = photo ? photo[i]! : field!.base[i]! + field!.gain[i]! * Math.sin(field!.phase[i]! - time)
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
    }

    const build = () => {
      if (!pixels) return
      const { width, height } = pixels
      if (image) photo = develop(image, width, height, focus, clear)
      if (!src) field = compose(shape, width, height, code, shown, clear, place)
    }

    const fit = () => {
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
        last = now
        if (growing) {
          shown = calm ? wanted.current : shown + (wanted.current - shown) * 0.22
          build()
        }
        warmth += ((pointer && zone.matches(':hover') ? 1 : 0) - warmth) * 0.25
        paint()
      }
      if (visible && ((moving && !calm && !src) || growing || warmth > 0.01)) frame = requestAnimationFrame(loop)
    }
    const start = () => {
      if (visible && !frame) frame = requestAnimationFrame(loop)
    }
    wake.current = start

    const follow = (event: PointerEvent) => {
      if (calm || event.pointerType !== 'mouse') return
      const area = frameBox.getBoundingClientRect()
      pointer = { x: (event.clientX - area.left) / cell, y: (event.clientY - area.top) / cell }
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
  }, [src, focus, kind, seed, clear, ax, ay, bright, moving])

  useEffect(() => {
    wanted.current = level
    wake.current()
  }, [level])

  return (
    <div ref={box} aria-hidden="true" style={{ viewTransitionName: name }} className={`overflow-hidden ${bright ? 'bg-volt' : 'bg-page'} ${className}`}>
      <canvas ref={canvas} width={1} height={1} className="absolute top-0 left-0 max-w-none [image-rendering:pixelated]" />
    </div>
  )
}
