import type { Person } from '~/features/people/types'
import type { Spot } from './types'

type Meta = Spot & { phx_ref: string; user: Person; training: boolean }
type Entries = Record<string, { metas: Meta[] }>
export type CrowdDiff = { joins: Entries; leaves: Entries }
export type Crowd = Record<string, Meta[]>
export type Soul = Spot & { user: Person; training: boolean }

const SEATS = 12
const RING = 118

export const crowdOf = (state: Entries): Crowd =>
  Object.fromEntries(Object.entries(state).map(([id, { metas }]) => [id, metas]))

export function applyCrowd(crowd: Crowd, { joins, leaves }: CrowdDiff): Crowd {
  const next = { ...crowd }
  for (const [id, { metas }] of Object.entries(joins)) {
    const fresh = new Set(metas.map(({ phx_ref }) => phx_ref))
    next[id] = [...(next[id] ?? []).filter(({ phx_ref }) => !fresh.has(phx_ref)), ...metas]
  }
  for (const [id, { metas }] of Object.entries(leaves)) {
    const gone = new Set(metas.map(({ phx_ref }) => phx_ref))
    const left = (next[id] ?? []).filter(({ phx_ref }) => !gone.has(phx_ref))
    if (left.length > 0) next[id] = left
    else delete next[id]
  }
  return next
}

export const soulsOf = (crowd: Crowd): Soul[] =>
  Object.keys(crowd)
    .sort()
    .flatMap((id) => crowd[id]?.at(-1) ?? [])

export type Seated = Soul & { left: number; top: number }

export function seat(souls: Soul[]): { seated: Seated[]; crowded: Record<string, number> } {
  const groups = new Map<string | null, Soul[]>()
  for (const soul of souls) groups.set(soul.circle_id, [...(groups.get(soul.circle_id) ?? []), soul])
  const crowded: Record<string, number> = {}
  const seated = [...groups].flatMap(([circle, members]) => {
    if (!circle) return members.map((soul) => ({ ...soul, left: soul.x, top: soul.y }))
    if (members.length > SEATS) crowded[circle] = members.length - SEATS
    const shown = members.slice(0, SEATS)
    return shown.map((soul, index) => {
      const angle = (index / Math.max(shown.length, 5)) * Math.PI * 2 + Math.PI * 0.62
      return { ...soul, left: soul.x + Math.cos(angle) * RING, top: soul.y + Math.sin(angle) * RING }
    })
  })
  return { seated: seated.sort((a, b) => (a.user.id < b.user.id ? -1 : 1)), crowded }
}
