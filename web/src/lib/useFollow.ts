import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

const CLOSE = 120
const PEEK = 96

type Options = { first?: string; last?: string; mine: boolean }

export function useFollow<T extends HTMLElement>({ first, last, mine }: Options) {
  const list = useRef<T>(null)
  const atEnd = useRef(true)
  const height = useRef(0)
  const seen = useRef<{ first?: string; last?: string }>({})
  const [away, setAway] = useState(false)
  const [missed, setMissed] = useState(0)

  const jump = useCallback((behavior: ScrollBehavior = 'smooth') => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior })
  }, [])

  useEffect(() => {
    const box = list.current
    if (!box) return
    const check = () => {
      height.current = box.scrollHeight
      atEnd.current = box.scrollHeight - box.scrollTop - box.clientHeight < CLOSE
      setAway(!atEnd.current)
      if (atEnd.current) setMissed(0)
    }
    const watch = new ResizeObserver(() => atEnd.current && jump('instant'))
    watch.observe(box)
    if (box.firstElementChild) watch.observe(box.firstElementChild)
    box.addEventListener('scroll', check, { passive: true })
    return () => {
      watch.disconnect()
      box.removeEventListener('scroll', check)
    }
  }, [jump])

  useLayoutEffect(() => {
    const box = list.current
    const before = seen.current
    if (!box || !last) return
    seen.current = { first, last }
    if (!before.last) {
      const fresh = box.querySelector<HTMLElement>('[data-fresh]')
      if (fresh) box.scrollTo({ top: box.scrollTop + fresh.getBoundingClientRect().top - box.getBoundingClientRect().top - PEEK, behavior: 'instant' })
      else jump('instant')
    } else if (before.last === last) {
      if (before.first !== first) box.scrollTop += box.scrollHeight - height.current
    } else if (mine || atEnd.current) jump()
    else setMissed((count) => count + 1)
    height.current = box.scrollHeight
  }, [first, last])

  return { list, away, missed, jump }
}
