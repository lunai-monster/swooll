import type { CSSProperties } from 'react'

const GAP = 8
const EDGE = 12

export function anchor(trigger: DOMRect, height: number, width = 208): CSSProperties {
  const below = innerHeight - trigger.bottom - GAP - EDGE
  const above = trigger.top - GAP - EDGE
  const up = below < height && above > below
  const right = trigger.left + trigger.width / 2 > innerWidth / 2
  return {
    minWidth: Math.min(Math.max(trigger.width, width), innerWidth - EDGE * 2),
    maxWidth: innerWidth - EDGE * 2,
    maxHeight: Math.min(height, up ? above : below),
    transformOrigin: `${right ? '100%' : '0'} ${up ? '100%' : '0'}`,
    ...(up ? { bottom: innerHeight - trigger.top + GAP } : { top: trigger.bottom + GAP }),
    ...(right ? { right: Math.max(EDGE, document.documentElement.clientWidth - trigger.right) } : { left: Math.max(EDGE, trigger.left) }),
  }
}
