import { BAYER } from '~/components/dither/tones'

const CELL = 7
const BAND = 0.2
const SPREAD = 0.42
const COVER = [21, 29, 64]
const TONES = [
  [32, 72, 232],
  [60, 195, 255],
  [240, 250, 255],
]

export function dissolve(card: HTMLElement, delay: number, duration: number) {
  const canvas = document.createElement('canvas')
  const width = Math.ceil(card.offsetWidth / CELL)
  const height = Math.ceil(card.offsetHeight / CELL)
  const context = canvas.getContext('2d')
  if (!context || !width || !height) return
  canvas.width = width
  canvas.height = height
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = `position:absolute;left:0;top:0;z-index:3;width:${width * CELL}px;height:${height * CELL}px;max-width:none;image-rendering:pixelated;pointer-events:none`
  const picture = context.createImageData(width, height)
  const pixels = picture.data
  const reach = Math.hypot(width / 2, height)

  const paint = (progress: number) => {
    const front = progress ** 0.8 * (1 + BAND + SPREAD)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const far = Math.hypot(x - width / 2, y) / reach
        const grain = (BAYER[(y % 8) * 8 + (x % 8)] ?? 0) / 64
        const age = front - far - grain * SPREAD
        const at = (y * width + x) * 4
        const tone = age <= 0 ? COVER : TONES[Math.min(2, Math.floor((age / BAND) * 3))]
        if (age >= BAND || !tone) {
          pixels[at + 3] = 0
          continue
        }
        pixels.set(tone, at)
        pixels[at + 3] = 255
      }
    }
    context.putImageData(picture, 0, 0)
  }

  paint(0)
  card.append(canvas)
  const started = performance.now() + delay
  const step = (now: number) => {
    const progress = Math.max(0, (now - started) / duration)
    if (progress >= 1 || !canvas.isConnected) return canvas.remove()
    paint(progress)
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

export function burst(area: DOMRect) {
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText = 'position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden'
  document.body.append(layer)
  const flights = Array.from({ length: 26 }, (_, index) => {
    const side = index % 2 ? 1 : -1
    const pixel = document.createElement('i')
    const size = [6, 9, 12][index % 3] ?? 6
    const tone = TONES[index % 3] ?? COVER
    const start = area.left + area.width / 2 + side * area.width * (0.18 + Math.random() * 0.32)
    pixel.style.cssText = `position:absolute;left:${start}px;top:${area.bottom - size}px;width:${size}px;height:${size}px;background:rgb(${tone.join(' ')})`
    layer.append(pixel)
    const across = side * (30 + Math.random() * 120)
    const up = -(24 + Math.random() * 90)
    return pixel.animate(
      [
        { transform: 'none', opacity: 1, easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)' },
        { transform: `translate(${across * 0.6}px, ${up}px)`, opacity: 1, offset: 0.42, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
        { transform: `translate(${across}px, ${40 + Math.random() * 50}px)`, opacity: 0 },
      ],
      { duration: 620 + Math.random() * 320, fill: 'both' },
    ).finished
  })
  void Promise.allSettled(flights).then(() => layer.remove())
}
