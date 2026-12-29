import { useEffect, useEffectEvent } from 'react'

export function useStep<T>(items: T[], at: number, go: (item: T) => void) {
  const step = useEffectEvent((event: KeyboardEvent) => {
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || items.length === 0) return
    event.preventDefault()
    const next = event.key === 'ArrowDown' ? at + 1 : at < 0 ? -1 : at - 1
    const target = items.at(next % items.length)
    if (target) go(target)
  })
  useEffect(() => {
    document.addEventListener('keydown', step, { capture: true })
    return () => document.removeEventListener('keydown', step, { capture: true })
  }, [])
}
