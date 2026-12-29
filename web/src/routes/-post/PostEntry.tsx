import { useRef } from 'react'
import { useBirth } from '~/features/posts/birth/useBirth'
import { EntryCard, isWordsOnly } from '~/features/posts/entry/EntryCard'
import { EntryPhotos, PlainFrame } from '~/features/posts/entry/EntryPhotos'
import { EntryText } from '~/features/posts/entry/EntryText'
import { RespectButton } from '~/features/posts/RespectButton'
import { ShareButton } from '~/features/posts/ShareButton'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { DeleteButton } from './DeleteButton'

export function PostEntry({ post }: { post: Post }) {
  const { account } = useSession()
  const card = useRef<HTMLElement>(null)
  useBirth(card, post.id, true)
  return (
    <EntryCard
      ref={card}
      post={post}
      hero
      photos={<EntryPhotos post={post} shape="natural" frame={PlainFrame} />}
      text={<EntryText text={post.body ?? ''} size={isWordsOnly(post) ? 'headline' : 'caption'} expanded />}
      actions={
        <>
          <RespectButton post={post} />
          <ShareButton post={post} />
          {account?.id === post.user.id ? (
            <div className="ml-auto">
              <DeleteButton post={post} />
            </div>
          ) : null}
        </>
      }
    />
  )
}
