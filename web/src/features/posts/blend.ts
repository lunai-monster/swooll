import type { Workout } from '~/features/workouts/types'
import type { Post } from './types'

export type Tile = { post: Post } | { workout: Workout }

export function blend(posts: Post[], workouts: Workout[]): Tile[] {
  const shown = new Set(posts.map((post) => post.workout?.id))
  return [
    ...posts.map((post) => ({ post, at: post.created_at })),
    ...workouts.filter((workout) => !shown.has(workout.id)).map((workout) => ({ workout, at: workout.started_at })),
  ].sort((a, b) => b.at.localeCompare(a.at))
}
