import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { addCircle, changeCircle, dropCircle, heatCircle, setFloor } from '~/features/floor/cache'
import { applyCrowd, type Crowd, type CrowdDiff, crowdOf, soulsOf } from '~/features/floor/crowd'
import { floorKey, forumKey, pinnedKey } from '~/features/floor/keys'
import { floorQuery } from '~/features/floor/queries'
import type { Circle, Spoke, Spot } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { useChannel } from '~/lib/channel/useChannel'
import { useRefresh } from '~/lib/useRefresh'

const HEARD = 7000
const THINKING = 4000
const CHEER = 1900
const TELL = 700

export type Echo = Spoke & { at: number }
export type Cheer = { key: number; user_id: string; emoji: string; turn: number }

export function useFloor(start: Spot, onGone: (id: string) => void) {
  const client = useQueryClient()
  const { account } = useSession()
  const refresh = useRefresh()
  const { data: circles } = useSuspenseQuery(floorQuery)
  const [crowd, setCrowd] = useState<Crowd>({})
  const [spot, setSpot] = useState(start)
  const [echoes, setEchoes] = useState<Record<string, Echo>>({})
  const [thoughts, setThoughts] = useState<Record<string, number>>({})
  const [cheers, setCheers] = useState<Cheer[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const place = useRef(spot)
  const count = useRef(0)
  const told = useRef(0)

  const later = (key: string, wait: number, run: () => void) => {
    clearTimeout(timers.current.get(key))
    timers.current.set(key, setTimeout(run, wait))
  }
  const forget = (id: string) => setThoughts(({ [id]: gone, ...rest }) => rest)

  const { connected, push } = useChannel('floor', {
    onJoin: ({ circles }: { circles: Circle[] }) => {
      setFloor(client, circles)
      push('move', place.current)
    },
    on: {
      'floor.reset': ({ circles }: { circles: Circle[] }) => setFloor(client, circles),
      presence_state: (state: Parameters<typeof crowdOf>[0]) => setCrowd(crowdOf(state)),
      presence_diff: (diff: CrowdDiff) => setCrowd((all) => applyCrowd(all, diff)),
      'circle.created': ({ circle }: { circle: Circle }) => addCircle(client, circle),
      'circle.removed': ({ id }: { id: string }) => {
        dropCircle(client, id)
        onGone(id)
      },
      'circle.pinned': ({ id, pinned }: { id: string; pinned: boolean }) => {
        changeCircle(client, id, { pinned })
        void refresh(pinnedKey)
      },
      'remark.deleted': ({ id, circle_id }: { id: string; circle_id: string }) => {
        setEchoes((all) => (all[circle_id]?.remark_id === id ? Object.fromEntries(Object.entries(all).filter(([key]) => key !== circle_id)) : all))
        void refresh(floorKey, forumKey)
      },
      'circle.spoke': (spoke: Spoke) => {
        heatCircle(client, spoke)
        forget(spoke.user_id)
        setEchoes((all) => ({ ...all, [spoke.circle_id]: { ...spoke, at: performance.now() } }))
        later(`echo ${spoke.circle_id}`, HEARD, () => setEchoes(({ [spoke.circle_id]: gone, ...rest }) => rest))
      },
      typing: ({ user_id, size }: { user_id: string; size: number }) => {
        if (size === 0) return forget(user_id)
        setThoughts((all) => ({ ...all, [user_id]: size }))
        later(`thought ${user_id}`, THINKING, () => forget(user_id))
      },
      cheer: ({ user_id, emoji }: { user_id: string; emoji: string }) => {
        const key = count.current++
        setCheers((all) => [...all.slice(-30), { key, user_id, emoji, turn: ((key * 47) % 50) - 25 }])
        later(`cheer ${key}`, CHEER, () => setCheers((all) => all.filter((other) => other.key !== key)))
      },
    },
  })

  useEffect(() => {
    const running = timers.current
    return () => running.forEach(clearTimeout)
  }, [])

  const move = useCallback(
    (next: Spot) => {
      place.current = next
      setSpot(next)
      push('move', next)
    },
    [push],
  )
  const think = (size: number) => {
    const now = Date.now()
    if (size > 0 && now - told.current < TELL) return
    told.current = size > 0 ? now : 0
    push('typing', { size: Math.min(size, 1000) })
  }

  const others = soulsOf(crowd).filter(({ user }) => user.id !== account?.id)
  const mine = account ? crowd[account.id]?.at(-1) : undefined
  const me = account ? [{ user: account, training: mine?.training ?? false, ...spot }] : []

  return { connected, circles, souls: [...others, ...me], spot, move, think, echoes, thoughts, cheers, cheer: (emoji: string) => push('cheer', { emoji }) }
}
