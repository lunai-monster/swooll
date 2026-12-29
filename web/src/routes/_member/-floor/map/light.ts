import { BAYER } from '~/components/dither/tones'

const CELL = 4
const GRID = 10
const WAVE = 1100
const DISC = 88
const CLEAR = 13
const FADE = 9
export const HEARING = 640

const COLORS = [
  [0, 0, 0],
  [35, 46, 92],
  [24, 33, 74],
  [32, 72, 232],
  [60, 195, 255],
] as const
const [DOT, COLD, LIT, SPARK] = [1, 2, 3, 4]

const petal = (angle: number, now: number, seed: number) =>
  0.07 * Math.sin(angle * 5 + now / 800 + seed) + 0.07 * Math.sin(angle * 8 - now / 1100 + seed)

export type Glow = { id: string; x: number; y: number; heat: number; chosen: boolean; swell: number; at: number; from: { x: number; y: number } | null }
export type View = { x: number; y: number; width: number; height: number; ear: { x: number; y: number }; zoom: number; clear: boolean }

export function mountLight(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  const swells = new Map<string, number>()
  let picture: ImageData | null = null
  let tones = new Uint8Array(0)

  const fit = (width: number, height: number) => {
    const columns = Math.ceil(width / CELL) + 1
    const rows = Math.ceil(height / CELL) + 1
    if (!context || (canvas.width === columns && canvas.height === rows && picture)) return
    canvas.width = columns
    canvas.height = rows
    canvas.style.width = `${columns * CELL}px`
    canvas.style.height = `${rows * CELL}px`
    picture = context.createImageData(columns, rows)
    tones = new Uint8Array(columns * rows)
  }

  return (view: View, glows: Glow[], now: number, calm: boolean) => {
    fit(view.width, view.height)
    if (!context || !picture) return
    const { width: columns, height: rows, data } = picture
    const { zoom } = view
    const ear = { x: view.ear.x * zoom, y: view.ear.y * zoom }
    const left = Math.floor(view.x / CELL)
    const top = Math.floor(view.y / CELL)
    canvas.style.transform = `translate(${left * CELL - view.x}px, ${top * CELL - view.y}px)`
    tones.fill(0)

    const put = (column: number, row: number, tone: number) => {
      if (column < 0 || row < 0 || column >= columns || row >= rows) return
      const at = row * columns + column
      if (tone > tones[at]!) tones[at] = tone
    }

    for (let row = (GRID - (((top % GRID) + GRID) % GRID)) % GRID; row < rows; row += GRID)
      for (let column = (GRID - (((left % GRID) + GRID) % GRID)) % GRID; column < columns; column += GRID) {
        const far = Math.hypot((column + left) * CELL - ear.x, (row + top) * CELL - ear.y)
        put(column, row, far < HEARING * zoom ? LIT : DOT)
      }

    for (const glow of glows) {
      if (!glow.from) continue
      const [x, y] = [glow.x * zoom, glow.y * zoom]
      const from = { x: glow.from.x * zoom, y: glow.from.y * zoom }
      const steps = Math.floor(Math.hypot(x - from.x, y - from.y) / 14)
      const drift = calm ? 0 : (now / 900) % 1
      for (let step = 0; step < steps; step++) {
        const share = (step + drift) / steps
        put(Math.round((from.x + (x - from.x) * share) / CELL) - left, Math.round((from.y + (y - from.y) * share) / CELL) - top, LIT)
      }
    }

    for (const { id, heat, chosen, swell, at, ...glow } of glows) {
      const [x, y] = [glow.x * zoom, glow.y * zoom]
      const eased = calm ? swell : (swells.get(id) ?? 0) + (swell - (swells.get(id) ?? 0)) * 0.14
      swells.set(id, eased)
      const live = heat > 0 || chosen
      const wave = calm ? 1 : (now - at) / WAVE
      const disc = (DISC + eased) * zoom
      const halo = (live ? 34 + Math.min(70, heat * 5) + (chosen ? 16 : 0) : 14) * zoom
      const front = disc + wave * 300 * zoom
      const reach = Math.max(disc + halo + 8, wave < 1 ? front + 26 : 0)
      const cx = x / CELL - left
      const cy = y / CELL - top
      const span = reach / CELL
      if (cx + span < 0 || cy + span < 0 || cx - span > columns || cy - span > rows) continue
      for (let row = Math.max(0, Math.floor(cy - span)); row < Math.min(rows, cy + span); row++)
        for (let column = Math.max(0, Math.floor(cx - span)); column < Math.min(columns, cx + span); column++) {
          const dx = (column - cx) * CELL
          const dy = (row - cy) * CELL
          const far = Math.sqrt(dx * dx + dy * dy)
          if (far > reach) continue
          const place = row * columns + column
          const base = live ? LIT : COLD
          if (far < disc) {
            if (tones[place]! < base) tones[place] = base
            continue
          }
          const grain = (BAYER[((row + top) & 7) * 8 + ((column + left) & 7)]! + 0.5) / 64
          const breath = live && !calm ? petal(Math.atan2(dy, dx), now, glow.x) : 0
          const crest = wave < 1 ? (1 - Math.abs(far - front) / 24) * (1 - wave) : 0
          const tone = crest * 1.3 > grain ? SPARK : 1 - (far - disc) / halo + breath > grain ? base : 0
          if (tone > tones[place]!) tones[place] = tone
        }
    }

    for (let row = 0; view.clear && row < Math.min(rows, CLEAR + FADE); row++)
      for (let column = 0; column < columns; column++) {
        const grain = (BAYER[((row + top) & 7) * 8 + ((column + left) & 7)]! + 0.5) / 64
        if ((row - CLEAR) / FADE < grain) tones[row * columns + column] = 0
      }

    for (let i = 0; i < tones.length; i++) {
      const color = COLORS[tones[i]!]!
      data[i * 4] = color[0]
      data[i * 4 + 1] = color[1]
      data[i * 4 + 2] = color[2]
      data[i * 4 + 3] = tones[i] ? 255 : 0
    }
    context.putImageData(picture, 0, 0)
  }
}
