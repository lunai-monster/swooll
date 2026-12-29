import { useEffect, useRef } from 'react'

export function useOneByOne<T extends HTMLElement>() {
  const list = useRef<T>(null)
  useEffect(() => {
    let busyUntil = 0
    let lastTime = 0
    let lastDelta = 0
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !list.current) return
      event.preventDefault()
      const now = performance.now()
      const delta = Math.abs(event.deltaY)
      const fresh = now - lastTime > 150 || (delta >= 50 && delta >= lastDelta)
      lastTime = now
      lastDelta = delta
      if (!fresh || now < busyUntil || delta === 0) return
      busyUntil = now + 600
      const slides = [...list.current.children]
      const current = slides.findIndex((slide) => slide.getBoundingClientRect().bottom > innerHeight / 2)
      const next = slides[current + Math.sign(event.deltaY)]
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      next?.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'start' })
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => window.removeEventListener('wheel', onWheel)
  }, [])
  return list
}
