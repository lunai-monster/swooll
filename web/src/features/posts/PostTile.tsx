import { Link } from '@tanstack/react-router'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { WorkoutTile } from '~/features/workouts/WorkoutTile'
import { tone } from './tones'
import type { Post } from './types'
import { Words } from './Words'

function PostWords({ post }: { post: Post }) {
  return (
    <Words text={plain(post.body ?? '')} by={post.user.name} className={`aspect-square ${tone(post.id)}`} />
  )
}

export function PostTile({ post }: { post: Post }) {
  const { t } = useSession()
  const cover = post.media.find((item) => item.url)
  if (!cover && post.workout) return <WorkoutTile workout={post.workout} />
  const label = cover?.alt ?? t('post.media', { name: post.user.name })
  const image = cover?.kind === 'image' ? cover.url : cover?.thumbnail_url
  return (
    <Link to="/p/$id" params={{ id: post.id }} data-morph={`post-${post.id}`} className="block">
      {image ? (
        <img src={image} alt={label} className="aspect-square w-full rounded-card object-cover" />
      ) : cover ? (
        <video src={cover.url!} preload="metadata" muted playsInline aria-label={label} className="aspect-square w-full rounded-card bg-black object-cover" />
      ) : (
        <PostWords post={post} />
      )}
    </Link>
  )
}
