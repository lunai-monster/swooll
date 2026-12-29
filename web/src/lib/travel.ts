import { yieldToClicks } from './yield'

type Origin = { x: number; y: number; key: string | null; link: Element; at: number }

const KINDS: Record<string, string> = { p: 'post', w: 'workout', gyms: 'gym' }

let origin: Origin | null = null
let turn = 0

function keyOf(path: string) {
  const [, kind, id] = path.split('/')
  return kind && id && KINDS[kind] ? `${KINDS[kind]}-${id}` : null
}

if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!(link instanceof HTMLAnchorElement)) return
      const area = link.getBoundingClientRect()
      const typed = event.detail === 0
      origin = {
        x: typed ? area.left + area.width / 2 : event.clientX,
        y: typed ? area.top + area.height / 2 : event.clientY,
        key: keyOf(link.pathname),
        link,
        at: performance.now(),
      }
    },
    { capture: true },
  )
  window.addEventListener('popstate', () => (origin = null), { capture: true })
}

const seen = (element: Element) => {
  const area = element.getBoundingClientRect()
  return area.width > 0 && area.bottom > 72 && area.top < innerHeight && area.right > 0 && area.left < innerWidth
}

function find(key: string, near?: Element) {
  const matches = [...document.querySelectorAll(`[data-morph="${CSS.escape(key)}"]`)].filter(seen)
  return matches.find((element) => near && element.contains(near)) ?? matches.find((element) => element.matches('[data-hero]')) ?? matches[0]
}

export async function travel(change: () => Promise<void> | void) {
  const root = document.documentElement
  const from = origin && performance.now() - origin.at < 4000 ? origin : null
  origin = null
  if (!document.startViewTransition || root.dataset.warp || matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  const mine = ++turn
  document.querySelectorAll('[data-morphing]').forEach((element) => element.removeAttribute('data-morphing'))
  const key = from ? from.key : document.querySelector('[data-hero]')?.getAttribute('data-morph')
  const x = from?.x ?? innerWidth / 2
  const y = from?.y ?? innerHeight / 2
  root.style.setProperty('--from-x', `${x}px`)
  root.style.setProperty('--from-y', `${y}px`)
  root.style.setProperty('--reach', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`)
  if (key) find(key, from?.link)?.setAttribute('data-morphing', '')
  const transition = document.startViewTransition(async () => {
    await change()
    document.querySelectorAll('[data-morphing]').forEach((element) => element.removeAttribute('data-morphing'))
    if (key) find(key)?.setAttribute('data-morphing', '')
  })
  yieldToClicks(transition)
  transition.ready.catch(() => {})
  void transition.finished
    .catch(() => {})
    .then(() => {
      if (mine === turn) document.querySelectorAll('[data-morphing]').forEach((element) => element.removeAttribute('data-morphing'))
    })
  return transition.updateCallbackDone
}
