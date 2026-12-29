import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { homesKey } from '~/features/feed/keys'
import { profilesKey } from '~/features/people/keys'
import { removePost } from '~/features/posts/cache'
import { deletePost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'

export function DeleteButton({ post }: { post: Post }) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const navigate = useNavigate()
  const [sure, setSure] = useState(false)
  const remove = useAction(
    () => deletePost({ data: post.id }),
    async () => {
      await navigate({ to: '/@{$username}', params: { username: account!.username } })
      removePost(client, post.id)
      await refresh(homesKey, profilesKey)
    },
  )
  return (
    <button
      type="button"
      aria-busy={remove.pending} disabled={remove.pending}
      onClick={() => (sure ? remove.run() : setSure(true))}
      onBlur={() => setSure(false)}
      className={`btn self-start ${sure ? 'bg-danger text-page' : 'bg-current/10 hover:bg-current/20'}`}
    >
      {sure ? t('post.deleteSure') : t('post.delete')}
    </button>
  )
}
