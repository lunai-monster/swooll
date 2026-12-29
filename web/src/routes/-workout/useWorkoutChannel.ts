import { useRef, useState } from 'react'
import { workoutKey } from '~/features/workouts/keys'
import { useChannel } from '~/lib/channel/useChannel'
import { useRefresh } from '~/lib/useRefresh'

export type Cheer = { key: number; emoji: string; left: number; turn: number }
const CHANGES = ['set.added', 'set.deleted', 'workout.finished', 'workout.deleted']

export function useWorkoutChannel(id: string, enabled: boolean) {
  const refresh = useRefresh()
  const next = useRef(0)
  const [viewers, setViewers] = useState(0)
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null)
  const [cheers, setCheers] = useState<Cheer[]>([])
  const reload = () => refresh(workoutKey(id))

  const { connected, push } = useChannel(enabled ? `workout:${id}` : null, {
    onJoin: reload,
    onEvent: (event, payload) => {
      if (CHANGES.includes(event)) void reload()
      if (event === 'set.added') setRestEndsAt(null)
      if (event === 'workout.viewers') setViewers(payload.count)
      if (event === 'workout.rest') setRestEndsAt(Date.parse(payload.ends_at))
      if (event === 'workout.cheer') {
        const cheer = {
          key: next.current++,
          emoji: payload.emoji,
          left: 10 + Math.random() * 80,
          turn: Math.random() * 50 - 25,
        }
        setCheers((all) => [...all.slice(-20), cheer])
        setTimeout(() => setCheers((all) => all.filter(({ key }) => key !== cheer.key)), 1800)
      }
    },
  })

  return {
    connected,
    viewers,
    restEndsAt,
    cheers,
    cheer: (emoji: string) => push('cheer', { emoji }),
    rest: (seconds: number) => push('rest', { seconds }),
  }
}
