type Birth = { from: DOMRect | null; before: Map<string, DOMRect>; at: number }

const FRESH = 4000
const births = new Map<string, Birth>()
const known = new Set<string>()
let origin: Element | null = null

export const entries = () => document.querySelectorAll<HTMLElement>('[data-entry]')

export const publishFrom = (element: Element | null) => {
  origin = element
}

export function announce(id: string, mine: boolean) {
  if (known.has(id)) return
  known.add(id)
  const before = new Map([...entries()].map((entry) => [entry.dataset.entry ?? '', entry.getBoundingClientRect()]))
  births.set(id, { from: mine && origin?.isConnected ? origin.getBoundingClientRect() : null, before, at: performance.now() })
}

export function takeBirth(id: string) {
  const birth = births.get(id)
  births.delete(id)
  return birth && performance.now() - birth.at < FRESH ? birth : null
}
