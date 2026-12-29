import type { Channel, Socket } from 'phoenix'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getSocketPass } from './channel.functions'

type Payload = Record<string, any>
type Handlers = { onEvent: (event: string, payload: Payload) => void; onJoin?: (reply: Payload) => void }

export function useChannel(topic: string | null, handlers: Handlers) {
  const latest = useRef(handlers)
  const channel = useRef<Channel | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    latest.current = handlers
  })

  useEffect(() => {
    if (!topic) return
    let socket: Socket | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    let attempts = 0

    const retry = () => {
      if (stopped) return
      const previous = socket
      socket = undefined
      previous?.disconnect()
      setConnected(false)
      clearTimeout(timer)
      timer = setTimeout(connect, Math.min(1000 * 2 ** attempts++, 15_000))
    }

    async function connect() {
      const [pass, phoenix] = await Promise.all([getSocketPass(), import('phoenix')]).catch(() => [])
      if (stopped) return
      if (!pass?.ok || !phoenix) return retry()
      const options = { authToken: pass.data.token, reconnectAfterMs: () => 3_600_000 }
      const current = new phoenix.Socket('/socket', options as ConstructorParameters<typeof Socket>[1])
      socket = current
      current.onClose(() => {
        if (socket === current) retry()
      })
      current.connect()
      const joined = current.channel(topic!)
      channel.current = joined
      joined.onMessage = (event, payload) => {
        if (!event.startsWith('phx_') && !event.startsWith('chan_')) latest.current.onEvent(event, payload ?? {})
        return payload
      }
      joined.join().receive('ok', (reply: Payload) => {
        attempts = 0
        setConnected(true)
        latest.current.onJoin?.(reply)
      })
    }

    void connect()
    return () => {
      stopped = true
      clearTimeout(timer)
      channel.current = null
      setConnected(false)
      socket?.disconnect()
    }
  }, [topic])

  const push = useCallback((event: string, payload: object) => channel.current?.push(event, payload), [])
  return { connected, push }
}
