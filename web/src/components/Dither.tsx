import { useEffect, useRef } from 'react'

const TONES = [
  [8, 14, 44],
  [32, 72, 232],
  [60, 195, 255],
  [240, 250, 255],
] as const
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]

const linear = (channel: number) => (channel / 255) ** 2.2
const LIGHT = TONES.map(([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b))
const SPREAD = [
  [1, 0],
  [2, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [0, 2],
] as const

function atkinson(light: Float32Array, columns: number, rows: number) {
  const steps = new Uint8Array(light.length)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x
      let step = 0
      for (let tone = 1; tone < LIGHT.length; tone++) {
        if (Math.abs(LIGHT[tone]! - light[i]!) < Math.abs(LIGHT[step]! - light[i]!)) step = tone
      }
      steps[i] = step
      const share = (light[i]! - LIGHT[step]!) / 8
      for (const [dx, dy] of SPREAD) {
        if (x + dx >= 0 && x + dx < columns && y + dy < rows) light[i + dy * columns + dx]! += share
      }
    }
  }
  return steps
}

type Props = { src?: string; focus?: string; seed?: string; level?: number; moving?: boolean; className?: string }

const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7)

function sample(image: HTMLImageElement, columns: number, rows: number, focus: string) {
  const [fx = 50, fy = 50] = focus.split(' ').map(Number.parseFloat)
  const scale = Math.max(columns / image.naturalWidth, rows / image.naturalHeight)
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  const buffer = document.createElement('canvas')
  buffer.width = columns
  buffer.height = rows
  const context = buffer.getContext('2d')!
  context.drawImage(image, ((columns - width) * fx) / 100, ((rows - height) * fy) / 100, width, height)
  const { data } = context.getImageData(0, 0, columns, rows)
  const light = Float32Array.from(
    { length: columns * rows },
    (_, i) => 0.2126 * linear(data[i * 4]!) + 0.7152 * linear(data[i * 4 + 1]!) + 0.0722 * linear(data[i * 4 + 2]!),
  )
  return atkinson(light, columns, rows)
}

export function Dither({ src, focus = '50% 50%', seed = '', level = 0.5, moving = false, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const target = canvas.current!
    const context = target.getContext('2d')!
    const cell = src ? 2 : 3
    const code = hash(seed)
    const spin = code % 2 ? 1 : -1
    const cx = 0.56 + ((code >> 3) % 20) / 100
    const cy = 0.3 + ((code >> 8) % 12) / 100
    const reach = 0.13 + Math.min(1, level) * 0.17
    const still = !moving || src !== undefined || matchMedia('(prefers-reduced-motion: reduce)').matches
    let image: HTMLImageElement | null = null
    let photo: Uint8Array | null = null
    let pixels: ImageData | null = null
    let visible = false
    let frame = 0
    let last = 0

    const paint = (time: number) => {
      if (!pixels || (src && !photo)) return
      const { width, height, data } = pixels
      const size = Math.min(width, height)
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = y * width + x
          const dx = (x - cx * width) / size
          const dy = (y - cy * height) / size
          const r = Math.hypot(dx, dy) + 0.004
          let step: number
          if (photo) {
            step = photo[i]!
          } else {
            const arm = Math.sin(2 * Math.atan2(dy, dx) + spin * (7 * Math.log(r) - time))
            const edge = Math.max(0, Math.min(1, (0.86 - y / height) * 2))
            const value = (1.35 * Math.exp(-r / reach) + 0.42 * Math.exp(-r / (reach * 2.6)) * (arm + 0.55)) * edge
            step = Math.floor(value * 3 + (BAYER[(y % 8) * 8 + (x % 8)]! + 0.5) / 64)
          }
          const tone = TONES[Math.max(0, Math.min(3, step))]!
          data[i * 4] = tone[0]
          data[i * 4 + 1] = tone[1]
          data[i * 4 + 2] = tone[2]
          data[i * 4 + 3] = 255
        }
      }
      context.putImageData(pixels, 0, 0)
    }

    const fit = () => {
      const { clientWidth, clientHeight } = box.current!
      const columns = Math.ceil(clientWidth / cell)
      const rows = Math.ceil(clientHeight / cell)
      if (!columns || !rows) return
      target.width = columns
      target.height = rows
      target.style.width = `${columns * cell}px`
      target.style.height = `${rows * cell}px`
      pixels = context.createImageData(columns, rows)
      if (image) photo = sample(image, columns, rows, focus)
      paint(last / 1000)
    }

    const loop = (now: number) => {
      if (now - last > 80) {
        last = now
        paint(now / 1000)
      }
      frame = requestAnimationFrame(loop)
    }

    const resize = new ResizeObserver(fit)
    resize.observe(box.current!)
    const sight = new IntersectionObserver(([entry]) => {
      if (still || entry!.isIntersecting === visible) return
      visible = entry!.isIntersecting
      if (visible) frame = requestAnimationFrame(loop)
      else cancelAnimationFrame(frame)
    })
    sight.observe(box.current!)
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
      resize.disconnect()
      sight.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [src, focus, seed, level, moving])

  return (
    <div ref={box} aria-hidden="true" className={`overflow-hidden bg-night ${className}`}>
      {src && <img src={src} alt="" className="absolute inset-0 size-full object-cover" style={{ objectPosition: focus }} />}
      <canvas ref={canvas} width={1} height={1} className="absolute top-0 left-0 max-w-none [image-rendering:pixelated]" />
    </div>
  )
}
