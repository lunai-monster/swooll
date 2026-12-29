import { useCallback, useState } from 'react'

const SETTLE = 250

export function useNearby() {
  const [near, setNear] = useState(false)
  const ref = useCallback((node: Element | null) => {
    if (!node) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const watch = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer)
        if (entry?.isIntersecting) timer = setTimeout(() => setNear(true), SETTLE)
        else setNear(false)
      },
      { rootMargin: '200px 0px' },
    )
    watch.observe(node)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
    }
  }, [])
  return { ref, near }
}
