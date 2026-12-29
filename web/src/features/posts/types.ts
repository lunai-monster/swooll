import type { Media } from '~/features/media/types'
import type { Person } from '~/features/people/types'
import type { Workout } from '~/features/workouts/types'

export type Post = {
  id: string
  body: string | null
  visibility: string
  respects_count: number
  comments_count: number
  respected_by_me: boolean
  created_at: string
  edited_at: string | null
  user: Person
  workout: Workout | null
  media: Media[]
}

export type Comment = { id: string; post_id: string; body: string; created_at: string; user: Person }
