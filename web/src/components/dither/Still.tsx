import type { StillRequest } from './scene'
import { stillOf } from './still'

export function Still(request: StillRequest) {
  return <span data-still="" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: stillOf(request) }} />
}

export function takeOver(canvas: HTMLCanvasElement) {
  const still = canvas.previousElementSibling
  if (!still?.firstChild) return
  const clear = () => still.replaceChildren()
  canvas.animate([{ opacity: 0 }, { opacity: 1 }], 260).finished.then(clear, clear)
}
