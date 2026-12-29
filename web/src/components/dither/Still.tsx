import type { StillRequest } from './scene'
import { stillOf } from './still'

export function Still(request: StillRequest) {
  return <span data-still="" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: stillOf(request) }} />
}

export type Grid = { columns: number; rows: number; style: string }

const imageBefore = (canvas: HTMLCanvasElement) => canvas.previousElementSibling?.querySelector('img')

export function gridOf(canvas: HTMLCanvasElement): Grid | null {
  const image = imageBefore(canvas)
  if (!image) return null
  return { columns: Number(image.dataset.columns), rows: Number(image.dataset.rows), style: image.style.cssText }
}

export function adopt(canvas: HTMLCanvasElement, { columns, rows, style }: Grid) {
  canvas.width = columns
  canvas.height = rows
  canvas.style.cssText = style
  canvas.dataset.fit = ''
}

export const replaceStill = (canvas: HTMLCanvasElement) => imageBefore(canvas)?.remove()
