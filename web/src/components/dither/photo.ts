import { edge } from './field'
import { LIGHT, luminance } from './tones'

const SPREAD = [
  [1, 0],
  [2, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [0, 2],
] as const

export function develop(image: HTMLImageElement, columns: number, rows: number, focus: string, clear: string) {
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
