import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { Media } from '~/features/media/types'
import { Video } from '~/features/media/Video'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'

type Shape = 'natural' | 'portrait'
type Frame = (props: { post: Post; className: string; children: ReactNode }) => ReactNode

function ratioOf(media: Media, shape: Shape) {
  if (shape === 'portrait') return 0.8
  const natural = media.width && media.height ? media.width / media.height : 1
  return Math.min(1.9, Math.max(0.8, natural))
}

export const LinkedFrame: Frame = ({ post, className, children }) => (
  <Link to="/p/$id" params={{ id: post.id }} className={className}>
    {children}
  </Link>
)

export const PlainFrame: Frame = ({ className, children }) => <div className={className}>{children}</div>

export function EntryPhotos({ post, shape, frame: Frame }: { post: Post; shape: Shape; frame: Frame }) {
  const { t } = useSession()
  const media = post.media.filter((item) => item.url)
  if (media.length === 0) return null
  const many = media.length > 1
  return (
    <div className={`grid gap-0.5 ${many ? 'grid-cols-2' : ''}`}>
      {media.map((item, index) => {
        const label = item.alt ?? t('post.media', { name: post.user.name })
        const wide = many && media.length % 2 === 1 && index === 0
        const style = { aspectRatio: wide ? 2 : many ? 1 : ratioOf(item, shape) }
        const span = `${wide ? 'col-span-2' : ''} ${shape === 'portrait' ? 'max-h-[70dvh]' : ''}`
        if (item.kind === 'video')
          return <Video key={item.id} media={item} label={label} style={style} className={`w-full object-cover ${span}`} />
        return (
          <Frame key={item.id} post={post} className={span}>
            <img src={item.url!} alt={label} loading="lazy" style={style} className={`w-full object-cover ${span}`} />
          </Frame>
        )
      })}
    </div>
  )
}
