import { useQueryClient } from '@tanstack/react-query'
import type { Person } from '~/features/people/types'
import { useSession } from '~/features/session/useSession'
import { useChannel } from '~/lib/channel/useChannel'
import { useTyping } from '~/lib/channel/useTyping'
import { addComment, type Edit, editPost, patchPost, removeComment, removePost } from './cache'
import { postKey, respectKey } from './keys'
import type { Comment, Post } from './types'

type Respected = { user: Person | null; active: boolean; respects_count: number }

export function usePostChannel(id: string, enabled: boolean, onGone?: () => void) {
  const { account } = useSession()
  const client = useQueryClient()
  const { typing, note, forget, announce } = useTyping()
  const busy = () => client.isMutating({ mutationKey: respectKey(id) }) > 0
  const leave = () => {
    removePost(client, id)
    onGone?.()
  }
  const { push } = useChannel(account && enabled ? `post:${id}` : null, {
    onJoin: ({ post: { respects_count, comments_count, respected_by_me } }: { post: Post }) => {
      const known = client.getQueryData<{ post: Post }>(postKey(id))?.post.comments_count
      if (known !== undefined && known !== comments_count) void client.invalidateQueries({ queryKey: postKey(id) })
      if (busy()) patchPost(client, id, () => ({ comments_count }))
      else patchPost(client, id, () => ({ respects_count, comments_count, respected_by_me }))
    },
    on: {
      'post.respected': ({ user, active, respects_count }: Respected) => {
        if (busy()) return
        patchPost(client, id, () => ({ respects_count, ...(user?.id === account?.id && { respected_by_me: active }) }))
      },
      'comment.created': ({ comment, comments_count }: { comment: Comment; comments_count: number }) => {
        forget(comment.user.id)
        addComment(client, comment, comments_count)
      },
      'comment.deleted': (gone: { id: string; comments_count: number }) =>
        removeComment(client, id, gone.id, gone.comments_count),
      typing: ({ user }: { user: Person }) => note(user.id, user.name),
      'post.updated': (edit: Edit) => editPost(client, edit),
      'post.deleted': leave,
      'access.revoked': leave,
    },
  })
  return { typing, announce: () => announce(() => push('typing')) }
}

export type Talk = ReturnType<typeof usePostChannel>
