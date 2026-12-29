import type { Media } from '~/features/media/types'
import type { Person } from '~/features/people/types'
import type { Workout } from '~/features/workouts/types'
import type { Topic } from './topics'

export type Reaction = { emoji: string; count: number; mine: boolean }
export type Quoted = { id: string; circle_id: string; body: string | null; user: Person }

export type Poll = { choices: string[]; counts: number[]; mine: number | null }

export type Remark = {
  id: string
  circle_id: string
  client_id: string | null
  body: string | null
  created_at: string
  edited_at: string | null
  reply_to_id: string | null
  reply_to: Quoted | null
  reactions: Reaction[]
  media: Media[]
  poll: Poll | null
  workout: Workout | null
  user: Person
}

export type Circle = {
  id: string
  title: string
  x: number
  y: number
  topic: Topic
  pinned: boolean
  home: boolean
  parent_id: string | null
  activity_id: string
  last_read_id: string | null
  remarks_count: number
  heat: number
  created_at: string
  user: Person | null
  origin: Quoted | null
  last_remark: Quoted | null
}

export type Seen = { circle_id: string; last_read_id: string }
export type Spot = { circle_id: string | null; x: number; y: number }
export type Spoke = { circle_id: string; remark_id: string; user_id: string; user: Person; body: string }

const HOT = 3_600_000
const heardAt = ({ activity_id }: Circle) => Number.parseInt(activity_id.replace('-', '').slice(0, 12), 16)

export const spokenAt = (circle: Circle) => new Date(heardAt(circle)).toISOString()
export const heatOf = (circle: Circle) => (Date.now() - heardAt(circle) < HOT ? circle.heat : 0)
export const isUnread = ({ last_read_id, activity_id }: Circle) => last_read_id !== null && last_read_id < activity_id
