import { type RefObject, useEffect, useState } from 'react'

const SETTLE = 250

export function useNearby(target: RefObject<Element | null>) {
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (!target.current) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const watch = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer)
        if (entry?.isIntersecting) timer = setTimeout(() => setNear(true), SETTLE)
        else setNear(false)
      },
      { rootMargin: '200px 0px' },
    )
    watch.observe(target.current)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
    }
  }, [target])
  return near
}
