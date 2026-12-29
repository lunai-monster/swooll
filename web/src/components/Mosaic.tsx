import type { Post, Workout } from '~/lib/types'
import { PostTile } from './Post'
import { WorkoutTile } from './Workout'

export type Tile = { post: Post } | { workout: Workout }

export function blend(posts: Post[], workouts: Workout[]): Tile[] {
  const shown = new Set(posts.map((post) => post.workout?.id))
  return [
    ...posts.map((post) => ({ post, at: post.created_at })),
    ...workouts.filter((workout) => !shown.has(workout.id)).map((workout) => ({ workout, at: workout.started_at })),
  ].sort((a, b) => b.at.localeCompare(a.at))
}

const rich = (tile: Tile) => 'post' in tile && tile.post.media.some((item) => item.url)

export function Mosaic({ tiles }: { tiles: Tile[] }) {
  let since = 6
  return (
    <ul className="grid grid-flow-dense grid-cols-2 gap-2 md:grid-cols-4 md:gap-3 min-[1720px]:grid-cols-6">
      {tiles.map((tile, index) => {
        const large = since >= 5 && rich(tile) && (tiles.length < 4 || tiles.length - index > 4)
        since = large ? 0 : since + 1
        const id = 'post' in tile ? tile.post.id : tile.workout.id
        return (
          <li key={id} className={large ? 'col-span-2 row-span-2' : ''}>
            {'post' in tile ? <PostTile post={tile.post} /> : <WorkoutTile workout={tile.workout} />}
          </li>
        )
      })}
    </ul>
  )
}
