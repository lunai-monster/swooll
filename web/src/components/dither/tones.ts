export const NIGHT = [
  [6, 10, 28],
  [32, 72, 232],
  [60, 195, 255],
  [240, 250, 255],
] as const

export const BRIGHT = [
  [32, 72, 232],
  [22, 50, 190],
  [60, 195, 255],
  [240, 250, 255],
] as const

export const NOVA = [
  [6, 10, 28],
  [98, 52, 232],
  [176, 148, 255],
  [240, 250, 255],
] as const

export const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]
const linear = (channel: number) => (channel / 255) ** 2.2
export const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
export const LIGHT = NIGHT.map(([r, g, b]) => luminance(r, g, b))
