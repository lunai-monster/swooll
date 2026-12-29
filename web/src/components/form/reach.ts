import { BAYER, NIGHT } from '~/components/dither/tones'

const CELL = 3
const CORE = 34
const WAVE = 620
const CLEAR = 21
const [, VOLT, GLOW] = NIGHT

type Spring = { at: number; speed: number; goal: number }

const spring = (at: number): Spring => ({ at, speed: 0, goal: at })

function pull(body: Spring, stiffness: number, damping: number, seconds: number) {
  body.speed += (stiffness * (body.goal - body.at) - damping * body.speed) * seconds
  body.at += body.speed * seconds
}

const resting = ({ at, speed, goal }: Spring) => Math.abs(goal - at) < 0.2 && Math.abs(speed) < 4

export function mountReach(canvas: HTMLCanvasElement, core: HTMLElement, count: number) {
  const context = canvas.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const x = spring(0)
  const reach = spring(0)
  let picked = 0
  let portion = 0
  let width = 0
  let height = 0
  let columns = 0
  let rows = 0
  let picture: ImageData | null = null
  let frame = 0
  let last = 0
  let waveAt = -Infinity
  let visible = false
  let drawn = 0

  const paint = (now: number) => {
    if (!context || !picture) return
    const pixels = picture.data
    const wave = (now - waveAt) / WAVE
    const front = wave * width
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const down = row * CELL - height / 2
        const far = Math.hypot(column * CELL - x.at, down)
        const slot = width / count
        const quiet = Math.hypot(((column * CELL) % slot) - slot / 2, down) < CLEAR
        const grain = quiet ? 0.5 : ((BAYER[(row % 8) * 8 + (column % 8)] ?? 0) + 0.5) / 64
        const crest = wave < 1 ? Math.max(0, 1 - Math.abs(far - front) / 22) * (1 - wave) : 0
        const glow = 1 - far / (CORE + reach.at * 0.09) + crest * 0.75
        const breath = calm ? 0 : 0.1 * Math.sin(far * 0.07 - now / 420)
        const volt = 1.12 - far / Math.max(1, reach.at) + crest + breath
        const tone = glow > grain ? GLOW : volt > grain ? VOLT : null
        const at = (row * columns + column) * 4
        if (tone) pixels.set(tone, at)
        pixels[at + 3] = tone ? 255 : 0
      }
    }
    context.putImageData(picture, 0, 0)
    core.style.opacity = '1'
    const stretch = Math.min(0.16, Math.abs(x.speed) / 5200)
    core.style.transform = `translateX(${x.at}px) scale(${1 + stretch}, ${1 - stretch * 0.7})`
  }

  const step = (now: number) => {
    const seconds = Math.min(0.032, (now - last) / 1000)
    last = now
    for (let part = 0; part < 4; part++) {
      pull(x, 330, 27, seconds / 4)
      pull(reach, 120, 19, seconds / 4)
    }
    const done = resting(x) && resting(reach) && now - waveAt > WAVE
    if (done) {
      x.at = x.goal
      reach.at = reach.goal
      x.speed = reach.speed = 0
    }
    if (!done || now - drawn > 66) {
      drawn = now
      paint(now)
    }
    frame = visible && !(done && calm) ? requestAnimationFrame(step) : 0
  }

  const aim = () => {
    x.goal = ((picked + 0.5) / count) * width
    reach.goal = 38 + portion * width
  }

  const settle = () => {
    aim()
    Object.assign(x, spring(x.goal))
    Object.assign(reach, spring(reach.goal))
    waveAt = -Infinity
    paint(performance.now())
  }

  const measure = () => {
    if (canvas.clientWidth === width || !canvas.clientWidth) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    columns = canvas.width = Math.ceil(width / CELL)
    rows = canvas.height = Math.ceil(height / CELL)
    picture = context?.createImageData(columns, rows) ?? null
    settle()
  }
  const observer = new ResizeObserver(measure)
  observer.observe(canvas)
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false
    if (!visible || frame || calm) return
    last = performance.now()
    frame = requestAnimationFrame(step)
  })
  sight.observe(canvas)

  return {
    go(index: number, share: number, animate: boolean) {
      picked = index
      portion = share
      if (!width) return measure()
      if (!animate || calm) return settle()
      aim()
      waveAt = performance.now()
      if (frame) return
      last = waveAt
      frame = requestAnimationFrame(step)
    },
    destroy() {
      observer.disconnect()
      sight.disconnect()
      cancelAnimationFrame(frame)
    },
  }
}
