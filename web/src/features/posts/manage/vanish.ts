import { entries } from '../birth/births'
import { burst } from '../birth/pixels'

const LEAVE = 300
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function closeGap(card: HTMLElement) {
  const before = new Map([...entries()].map((entry) => [entry, entry.getBoundingClientRect()]))
  const observer = new MutationObserver(() => {
    if (card.isConnected) return
    observer.disconnect()
    for (const [entry, was] of before) {
      if (!entry.isConnected) continue
      const now = entry.getBoundingClientRect()
      const [x, y] = [was.left - now.left, was.top - now.top]
      if ((!x && !y) || (now.top > innerHeight && was.top > innerHeight)) continue
      entry.animate([{ translate: `${x}px ${y}px` }, { translate: '0 0' }], { duration: 520, easing: 'cubic-bezier(0.3, 0, 0.1, 1)' })
    }
  })
  observer.observe(document.body, { childList: true, subtree: true })
  setTimeout(() => observer.disconnect(), 6000)
}

export async function vanish(card: HTMLElement | null) {
  if (!card || calm()) return () => {}
  burst(card.getBoundingClientRect())
  const exit = card.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 1, transform: 'scale(1.015)', offset: 0.25 },
      { opacity: 0, transform: 'scale(0.9) translateY(12px)' },
    ],
    { duration: LEAVE, easing: 'ease-in', fill: 'forwards' },
  )
  await exit.finished
  closeGap(card)
  return () => exit.cancel()
}
