export const KINDS = ['vortex', 'ridge', 'ripple', 'rays'] as const
export type Kind = (typeof KINDS)[number]
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value))

export function edge(clear: string, x: number, y: number, tall: boolean) {
  let value = 1
  if (clear.includes('half')) value *= tall ? smooth((0.4 - y) * 4) * smooth((x + y - 0.24) * 2.2) : smooth((x - 0.34) * 2.6)
  if (clear.includes('bottom')) value *= smooth((0.9 - y) * 1.9)
  if (clear.includes('top')) value *= smooth(y * 5 + 0.15)
  if (clear.includes('left')) value *= smooth((x - 0.04) * 2.4)
  if (clear.includes('right')) value *= smooth((0.96 - x) * 2.4)
  return value
}

export type Field = { base: Float32Array; gain: Float32Array; phase: Float32Array }

export function compose(kind: Kind, columns: number, rows: number, code: number, level: number, clear: string, at?: readonly [number, number]): Field {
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
