import type { Kind } from './field'

export type Spot = readonly [number, number]

export type StillRequest = {
  kind?: Kind
  code: number
  level: number
  clear: string
  at?: Spot
  bright?: boolean
  nova?: boolean
  frame?: Frame
  photo?: Photo
  focus?: string
}

export const FRAMES = {
  screen: { wide: [1440, 900], slim: [390, 760] },
  page: { wide: [1440, 900], slim: [390, 1000] },
  banner: { wide: [1440, 540], slim: [390, 560] },
  half: { wide: [720, 900], slim: [390, 515] },
  panel: { wide: [680, 480], slim: [358, 480] },
  tower: { wide: [304, 364], slim: [240, 160] },
  portrait: { wide: [304, 560], slim: null },
  entry: { wide: [600, 384], slim: [358, 352] },
  gym: { wide: [451, 338], slim: [358, 288] },
  aside: { wide: [352, 352], slim: null },
  lead: { wide: [906, 338], slim: [358, 288] },
  strip: { wide: [320, 160], slim: [240, 160] },
  emblem: { wide: [352, 352], slim: [224, 224] },
  badge: { wide: [112, 112], slim: [96, 96] },
  tile: { wide: [335, 335], slim: [175, 175] },
} as const

export type Frame = keyof typeof FRAMES

export const PHOTOS = {
  auth: { wide: { src: '/dither/auth-wide.png', columns: 432, rows: 450 }, slim: null },
  end: { wide: { src: '/dither/end-wide.png', columns: 490, rows: 450 }, slim: { src: '/dither/end-slim.png', columns: 195, rows: 240 } },
  curl: { wide: { src: '/dither/curl-wide.png', columns: 399, rows: 128 }, slim: { src: '/dither/curl-slim.png', columns: 179, rows: 128 } },
} as const

export type Photo = keyof typeof PHOTOS

export const CELL = 3

export function gravityOf(code: number, clear: string, tall: boolean, at?: Spot) {
  const center: Spot = tall && clear.includes('low') ? [0.68, 0.4] : tall && clear.includes('half') ? [0.7, 0.2] : (at ?? [0.62, 0.36])
  return { center, phase: code % 100, roll: ((code % 100) / 100 - 0.5) * 0.9, tilt: 0.2 + ((code >> 4) % 20) / 100 }
}
