import type { Spot } from './scene'

const soft = (value: number) => {
  const v = Math.max(0, Math.min(1, value))
  return v * v * (3 - 2 * v)
}
const smoothstep = (from: number, to: number, value: number) => soft((value - from) / (to - from))
const fract = (value: number) => value - Math.floor(value)
const bayer2 = (x: number, y: number) => fract(Math.floor(x) * 0.5 + Math.floor(y) ** 2 * 0.75)
const bayer8 = (x: number, y: number) => bayer2(x / 4, y / 4) / 16 + bayer2(x / 2, y / 2) / 4 + bayer2(x, y)

function grain(x: number, y: number, z: number) {
  const [a, b, c] = [x, y, z].map((v) => fract(v * 0.3183 + 0.1) * 17) as [number, number, number]
  return fract(a * b * c * (a + b + c))
}

function keepOf(clear: string, tall: boolean) {
  const has = (side: string) => clear.includes(side)
  const [half, low, top, right, bottom, left] = ['half', 'low', 'top', 'right', 'bottom', 'left'].map(has)
  return (x: number, y: number) => {
    let value = 1
    if (half && low && tall) value *= soft((y - 0.2) * 7) * soft((0.6 - y) * 7)
    else if (half || low) value *= tall ? soft((0.46 - y) * 4) * soft((x + y - 0.1) * 2.4) : soft((x - 0.3) * 2.8)
    if (top) value *= soft(y * 6 + 0.2)
    if (right) value *= soft((0.96 - x) * 2.4)
    if (bottom) value *= soft((0.92 - y) * 2.2)
    if (left) value *= soft((x - 0.04) * 2.4)
    return value
  }
}

type Look = { center: Spot; phase: number; roll: number; tilt: number; mass: number; clear: string }

export function gravitySteps(width: number, height: number, { center, phase: time, roll, tilt, mass, clear }: Look) {
  const steps = new Uint8Array(width * height)
  const keep = keepOf(clear, height > width)
  const unit = Math.min(width, height)
  const radius = 0.07 + 0.13 * mass
  const zoom = 2.6 / (13 * radius)
  const [cr, sr, ct, st] = [Math.cos(roll), Math.sin(roll), Math.cos(tilt), Math.sin(tilt)]
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const cx = column + 0.5
      const cy = row + 0.5
      const kept = keep(cx / width, cy / height)
      if (kept < 0.004) continue
      const ux = (cx - center[0] * width) / unit
      const uy = -(cy - center[1] * height) / unit
      const far = Math.hypot(ux, uy)
      let vx = (ux * cr + uy * sr) * zoom
      let vy = (uy * cr - ux * sr) * zoom
      let vz = 1
      const size = Math.hypot(vx, vy, vz)
      vx /= size
      vy /= size
      vz /= size
      const turned = vy * ct + vz * st
      vz = vz * ct - vy * st
      vy = turned
      let px = vx * 3
      let py = -13 * st + vy * 3
      let pz = -13 * ct + vz * 3
      const h2 = (py * vz - pz * vy) ** 2 + (pz * vx - px * vz) ** 2 + (px * vy - py * vx) ** 2
      let light = 0
      let cover = 0
      let nearest = 100
      let lost = false
      for (let i = 0; i < 72; i++) {
        const r2 = px * px + py * py + pz * pz
        const r = Math.sqrt(r2)
        if (r < nearest) nearest = r
        if (r < 1) {
          lost = true
          break
        }
        if (r > 12 && px * vx + py * vy + pz * vz > 0) break
        const span = Math.max(0.06, Math.min(1.1, r * 0.15))
        const [bx, by, bz] = [px, py, pz]
        const pull = ((-1.5 * h2) / (r2 * r2 * r)) * span
        vx += pull * px
        vy += pull * py
        vz += pull * pz
        px += vx * span
        py += vy * span
        pz += vz * span
        if (by * py >= 0) continue
        const cut = by / (by - py)
        const hx = bx + (px - bx) * cut
        const hz = bz + (pz - bz) * cut
        const q = Math.hypot(hx, hz)
        if (q <= 2 || q >= 9) continue
        const angle = Math.atan2(hz, hx)
        const arms = Math.sin(2 * angle + 5 * Math.log(q) - time * 1.3)
        const rings = Math.sin(q * 8 + Math.sin(angle * 3 - time) * 0.8)
        const shift = 1 + (0.5 * (hz * vx - hx * vz)) / (q * Math.hypot(vx, vy, vz))
        const glow =
          1.9 * Math.exp((2 - q) * 0.4) * smoothstep(9, 4.5, q) * smoothstep(1.9, 2.5, q) * (0.66 + 0.3 * arms + 0.16 * rings) * shift * shift
        light += (1 - cover) * glow
        cover += (1 - cover) * Math.max(0, Math.min(0.8, glow))
      }
      if (!lost) {
        light += (1 - cover) * (1.1 * Math.exp(-7 * Math.abs(nearest - 1.58)) + 0.2 * Math.exp(-far / (radius * 2.6)))
        const speed = Math.hypot(vx, vy, vz)
        const star = grain(Math.floor((vx / speed) * 120), Math.floor((vy / speed) * 120), Math.floor((vz / speed) * 120))
        if (star > 0.9965) light += (1 - cover) * (0.2 + 0.25 * Math.sin(time * 1.5 + star * 900))
      }
      steps[row * width + column] = Math.max(0, Math.min(3, Math.floor(light * kept * 3 + bayer8(cx, cy) + 0.004)))
    }
  }
  return steps
}
