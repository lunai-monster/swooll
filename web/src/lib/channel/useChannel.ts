import { useCallback, useEffect, useRef, useState } from 'react'
import { listen, send } from './hub'

type Handlers = { on: Record<string, (payload: any) => void>; onJoin?: (reply: any) => void }

export function useChannel(topic: string | null, handlers: Handlers) {
  const latest = useRef(handlers)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    latest.current = handlers
  })

  useEffect(() => {
    if (!topic) return
    const stop = listen(topic, {
      onEvent: (event, payload) => latest.current.on[event]?.(payload),
      onJoin: (reply) => latest.current.onJoin?.(reply),
      onConnected: setConnected,
    })
    return () => {
      stop()
      setConnected(false)
    }
  }, [topic])

  const push = useCallback((event: string, payload: object = {}) => topic && send(topic, event, payload), [topic])
  return { connected, push }
}
