import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { deletePost } from './functions'
import type { Post } from './types'

export function DeleteButton({ post }: { post: Post }) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const [sure, setSure] = useState(false)
  const remove = useAction(
    () => deletePost({ data: post.id }),
    async () => {
      await navigate({ to: '/@{$username}', params: { username: account!.username } })
      await Promise.all([
        client.invalidateQueries({ queryKey: ['home'] }),
        client.invalidateQueries({ queryKey: ['profile'] }),
      ])
    },
  )
  return (
    <button
      type="button"
      disabled={remove.pending}
      onClick={() => (sure ? remove.run() : setSure(true))}
      onBlur={() => setSure(false)}
      className={`btn self-start ${sure ? 'bg-danger text-page' : 'btn-soft'}`}
    >
      {sure ? t('post.deleteSure') : t('post.delete')}
    </button>
  )
}
