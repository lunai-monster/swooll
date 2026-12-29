import { useCallback, useEffect, useRef, useState } from 'react'

const LASTS = 3500
const EVERY = 2000

export function useTyping() {
  const [names, setNames] = useState<Record<string, string>>({})
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const sentAt = useRef(0)

  const forget = useCallback((id: string) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setNames(({ [id]: gone, ...rest }) => rest)
  }, [])

  const note = useCallback(
    (id: string, name: string) => {
      clearTimeout(timers.current.get(id))
      timers.current.set(id, setTimeout(() => forget(id), LASTS))
      setNames((all) => ({ ...all, [id]: name }))
    },
    [forget],
  )

  const announce = useCallback((tell: () => void) => {
    const now = Date.now()
    if (now - sentAt.current < EVERY) return
    sentAt.current = now
    tell()
  }, [])

  useEffect(() => {
    const running = timers.current
    return () => running.forEach(clearTimeout)
  }, [])

  return { typing: Object.values(names), note, forget, announce }
}
