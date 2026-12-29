import { useEffect, useRef, useState } from 'react'

export function useCount(target: number) {
  const [value, setValue] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    const start = from.current
    if (start === target) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = target
      setValue(target)
      return
    }
    let frame = 0
    const begun = performance.now()
    const step = (now: number) => {
      const part = Math.min(1, (now - begun) / 600)
      from.current = part === 1 ? target : start + (target - start) * (1 - (1 - part) ** 4)
      setValue(from.current)
      if (part < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])
  return value
}
