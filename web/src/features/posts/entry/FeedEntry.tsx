import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Icon } from '~/components/Icon'
import { Ticker } from '~/components/Ticker'
import { ACTION } from '~/features/posts/action'
import { CommentForm, CommentList } from '~/features/posts/Comments'
import { postQuery } from '~/features/posts/queries'
import { RespectButton } from '~/features/posts/RespectButton'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { type Density, EntryCard, isWordsOnly } from './EntryCard'
import { EntryPhotos, LinkedFrame } from './EntryPhotos'
import { EntryText } from './EntryText'

function Thread({ id }: { id: string }) {
  const { data } = useQuery(postQuery(id))
  return (
    <div className="grid gap-6 bg-soft p-5 text-ink md:p-7">
      <CommentForm id={id} />
      {data ? <CommentList comments={data.comments} /> : null}
    </div>
  )
}

export function FeedEntry({ post, density = 'cosy' }: { post: Post; density?: Density }) {
  const { t } = useSession()
  const [talking, setTalking] = useState(false)
  return (
    <EntryCard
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
        </>
      }
    >
      {talking ? <Thread id={post.id} /> : null}
    </EntryCard>
  )
}
