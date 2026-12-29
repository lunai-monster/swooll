import { useQueryClient } from '@tanstack/react-query'
import { type Channel, Socket } from 'phoenix'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getSocketPass } from '~/server/functions'
import { workoutQuery } from './queries'

export type Cheer = { key: number; emoji: string; left: number; turn: number }

const CHANGES = ['set.added', 'set.deleted', 'workout.finished', 'workout.deleted']

export function useWorkoutChannel(id: string, enabled: boolean) {
  const client = useQueryClient()
  const channel = useRef<Channel | null>(null)
  const [connected, setConnected] = useState(false)
  const [viewers, setViewers] = useState(0)
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null)
  const [cheers, setCheers] = useState<Cheer[]>([])

  useEffect(() => {
    if (!enabled) return
    let socket: Socket | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    let attempts = 0
    let next = 0

    const refresh = () => client.invalidateQueries({ queryKey: workoutQuery(id).queryKey })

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
      const pass = await getSocketPass().catch(() => null)
      if (stopped) return
      if (!pass?.ok) return retry()
      const options = { authToken: pass.data.token, reconnectAfterMs: () => 3_600_000 }
      const current = new Socket('/socket', options as ConstructorParameters<typeof Socket>[1])
      socket = current
      current.onClose(() => {
        if (socket === current) retry()
      })
      current.connect()

      const joined = current.channel(`workout:${id}`)
      channel.current = joined
      for (const event of CHANGES) joined.on(event, refresh)
      joined.on('set.added', () => setRestEndsAt(null))
      joined.on('workout.viewers', ({ count }: { count: number }) => setViewers(count))
      joined.on('workout.rest', ({ ends_at }: { ends_at: string }) => setRestEndsAt(Date.parse(ends_at)))
      joined.on('workout.cheer', ({ emoji }: { emoji: string }) => {
        const cheer = { key: next++, emoji, left: 10 + Math.random() * 80, turn: Math.random() * 50 - 25 }
        setCheers((all) => [...all.slice(-20), cheer])
        setTimeout(() => setCheers((all) => all.filter(({ key }) => key !== cheer.key)), 1800)
      })
      joined.join().receive('ok', () => {
        attempts = 0
        setConnected(true)
        void refresh()
      })
    }

    void connect()
    return () => {
      stopped = true
      clearTimeout(timer)
      channel.current = null
      socket?.disconnect()
    }
  }, [client, enabled, id])

  const cheer = useCallback((emoji: string) => channel.current?.push('cheer', { emoji }), [])
  return { connected, viewers, restEndsAt, cheers, cheer }
}
