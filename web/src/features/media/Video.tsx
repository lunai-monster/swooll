import type { CSSProperties } from 'react'
import type { Media } from './types'

type Props = { media: Media; label: string; className: string; style?: CSSProperties }

export function Video({ media, label, className, style }: Props) {
  return (
    <video
      src={media.url!}
      poster={media.thumbnail_url ?? undefined}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      style={style}
      className={`${className} bg-black`}
    />
  )
}
