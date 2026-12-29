import { expect, it } from 'vitest'
import type { Workout } from '~/features/workouts/types'
import { blend } from './blend'
import type { Post } from './types'

it('blends posts with workouts not already shown, newest first', () => {
  const post = (id: string, created_at: string, workout: { id: string } | null = null) => ({ id, created_at, workout }) as unknown as Post
  const workout = (id: string, started_at: string) => ({ id, started_at }) as unknown as Workout
  const tiles = blend(
    [post('p1', '2026-12-29T10:00:00Z', { id: 'w1' }), post('p2', '2026-12-27T10:00:00Z')],
    [workout('w1', '2026-12-29T09:00:00Z'), workout('w2', '2026-12-28T09:00:00Z')],
  )
  expect(tiles.map((tile) => ('post' in tile ? tile.post.id : tile.workout.id))).toEqual(['p1', 'w2', 'p2'])
})
