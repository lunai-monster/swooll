import { useEffect, useRef } from 'react'

const CLOSE = 160

export function useFollow(last: string | undefined, mine: boolean) {
  const list = useRef<HTMLOListElement>(null)
  const opened = useRef(false)
  const atEnd = useRef(true)
  useEffect(() => {
    const box = list.current
    if (!box) return
    const check = () => {
      atEnd.current = box.scrollHeight - box.scrollTop - box.clientHeight < CLOSE
    }
    box.addEventListener('scroll', check, { passive: true })
    return () => box.removeEventListener('scroll', check)
  }, [])
  useEffect(() => {
    const box = list.current
    if (box && (mine || atEnd.current)) box.scrollTo({ top: box.scrollHeight, behavior: opened.current ? 'smooth' : 'instant' })
    opened.current = true
  }, [last])
  return list
}
