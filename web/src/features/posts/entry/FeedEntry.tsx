import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Icon } from '~/components/Icon'
import { Ticker } from '~/components/Ticker'
import { ACTION } from '~/features/posts/action'
import { useBirth } from '~/features/posts/birth/useBirth'
import { Comments } from '~/features/posts/Comments'
import { postQuery } from '~/features/posts/queries'
import { RespectButton } from '~/features/posts/RespectButton'
import { ShareButton } from '~/features/posts/ShareButton'
import type { Post } from '~/features/posts/types'
import { type Talk, usePostChannel } from '~/features/posts/usePostChannel'
import { useSession } from '~/features/session/useSession'
import { useNearby } from '~/lib/useNearby'
import { type Density, EntryCard, isWordsOnly } from './EntryCard'
import { EntryPhotos, LinkedFrame } from './EntryPhotos'
import { EntryText } from './EntryText'

function Thread({ post, talk }: { post: Post; talk: Talk }) {
  const { data } = useQuery(postQuery(post.id))
  return (
    <div className="bg-soft p-5 text-ink md:p-7">
      <Comments post={post} comments={data?.comments} talk={talk} />
    </div>
  )
}

export function FeedEntry({ post, density = 'cosy' }: { post: Post; density?: Density }) {
  const { t } = useSession()
  const [talking, setTalking] = useState(false)
  const card = useRef<HTMLElement>(null)
  const near = useNearby(card)
  useBirth(card, post.id)
  const talk = usePostChannel(post.id, near)
  return (
    <EntryCard
      ref={card}
      post={post}
      density={density}
      photos={<EntryPhotos post={post} shape={density === 'roomy' ? 'portrait' : 'natural'} frame={LinkedFrame} />}
      text={<EntryText text={post.body ?? ''} size={isWordsOnly(post) ? 'headline' : 'caption'} />}
      actions={
        <>
          <RespectButton post={post} />
          <button
            type="button"
            aria-expanded={talking}
            onClick={() => setTalking((open) => !open)}
            className={`${ACTION} bg-current/10 hover:bg-current/20`}
          >
            <Icon name="comment" />
            <span className="sr-only">{t('post.comments')} </span>
            <Ticker value={post.comments_count} />
          </button>
          <ShareButton post={post} />
        </>
      }
    >
      {talking ? <Thread post={post} talk={talk} /> : null}
    </EntryCard>
  )
}
