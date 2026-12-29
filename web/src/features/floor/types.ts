import type { Person } from '~/features/people/types'

export type Remark = { id: string; circle_id: string; client_id: string | null; body: string; created_at: string; user: Person }

export type Circle = {
  id: string
  title: string
  x: number
  y: number
  parent_id: string | null
  activity_id: string
  remarks_count: number
  heat: number
  created_at: string
  user: Person | null
  origin: Remark | null
}

export type Spot = { circle_id: string | null; x: number; y: number }
export type Spoke = { circle_id: string; remark_id: string; user_id: string; body: string }

const HOT = 3_600_000
const heardAt = ({ activity_id }: Circle) => Number.parseInt(activity_id.replace('-', '').slice(0, 12), 16)

export const spokenAt = (circle: Circle) => new Date(heardAt(circle)).toISOString()
export const heatOf = (circle: Circle) => (Date.now() - heardAt(circle) < HOT ? circle.heat : 0)
