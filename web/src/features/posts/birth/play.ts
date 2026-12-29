import { entries, takeBirth } from './births'
import { burst, dissolve } from './pixels'

const FALL = 420
const SETTLE = 480
const SPRING = 'cubic-bezier(0.25, 1.3, 0.4, 1)'

const onScreen = ({ top, bottom }: DOMRect) => bottom > 0 && top < innerHeight

function makeRoom(card: HTMLElement, before: Map<string, DOMRect>, landing: number) {
  const home = card.getBoundingClientRect()
  for (const entry of entries()) {
    if (entry === card) continue
    const now = entry.getBoundingClientRect()
    const was = before.get(entry.dataset.entry ?? '')
    if (!onScreen(now) && !(was && onScreen(was))) continue
    if (was && (was.top !== now.top || was.left !== now.left))
      entry.animate([{ translate: `${was.left - now.left}px ${was.top - now.top}px` }, { translate: '0 0' }], {
        duration: landing || 520,
        easing: 'cubic-bezier(0.3, 0, 0.1, 1)',
        fill: 'backwards',
      })
    if (!landing || now.top < home.top) continue
    const distance = Math.hypot(now.left - home.left, now.top - home.bottom)
    const force = Math.max(3, 14 - distance / 70)
    entry.animate([{ transform: 'none' }, { transform: `translateY(${force}px)`, offset: 0.22 }, { transform: 'none' }], {
      duration: SETTLE,
      delay: landing + Math.min(120, distance / 8),
      easing: 'ease-out',
    })
  }
}

function fall(card: HTMLElement, from: DOMRect) {
  const to = card.getBoundingClientRect()
  const x = Math.min(from.right - to.width, Math.max(from.left, to.left)) - to.left
  const y = from.top - to.top
  card.style.zIndex = '5'
  const drop = card.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(0.97)`, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' },
      { transform: `translate(${x * 0.7}px, ${y - 26}px) scale(1) rotate(-1.2deg)`, offset: 0.3, easing: 'cubic-bezier(0.6, 0, 0.95, 0.6)' },
      { transform: 'none', offset: FALL / (FALL + SETTLE), easing: 'ease-out' },
      { transform: 'translateY(5px) scale(1.012, 0.975)', offset: (FALL + 70) / (FALL + SETTLE), easing: SPRING },
      { transform: 'none' },
    ],
    { duration: FALL + SETTLE },
  )
  setTimeout(() => {
    if (!card.isConnected) return
    burst(card.getBoundingClientRect())
    navigator.vibrate?.(14)
  }, FALL)
  void drop.finished.catch(() => {}).then(() => card.style.removeProperty('z-index'))
}

export function play(card: HTMLElement, id: string, still: boolean) {
  const birth = takeBirth(id)
  if (!birth || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (still) return dissolve(card, 260, 900)
  makeRoom(card, birth.before, birth.from ? FALL : 0)
  if (!onScreen(card.getBoundingClientRect())) return
  if (birth.from) fall(card, birth.from)
  else card.animate([{ opacity: 0, transform: 'translateY(-20px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' })
  dissolve(card, birth.from ? 0 : 120, birth.from ? 900 : 760)
}
