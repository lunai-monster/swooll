import { useQueryClient } from '@tanstack/react-query'
import { useMatchRoute, useNavigate } from '@tanstack/react-router'
import type { RefObject } from 'react'
import { homesKey } from '~/features/feed/keys'
import { blockedKey, profilesKey } from '~/features/people/keys'
import { setBlock } from '~/features/people/people.functions'
import { removeAuthor, removePost } from '~/features/posts/cache'
import { deletePost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'
import { vanish } from './vanish'

export function useManage(post: Post, menu: RefObject<HTMLElement | null>) {
  const client = useQueryClient()
  const refresh = useRefresh()
  const navigate = useNavigate()
  const alone = useMatchRoute()({ to: '/p/$id', params: { id: post.id } }) !== false

  const remove = useAction(
    async () => {
      menu.current?.hidePopover()
      const restore = await vanish(menu.current?.closest<HTMLElement>('[data-entry]') ?? null)
      const result = await deletePost({ data: post.id })
      if (!result.ok) {
        restore()
        menu.current?.showPopover()
      }
      return result
    },
    async () => {
      if (alone) await navigate({ to: '/@{$username}', params: { username: post.user.username } })
      removePost(client, post.id)
      await refresh(homesKey, profilesKey)
    },
  )
  const block = useAction(
    () => setBlock({ data: { id: post.user.username, active: true } }),
    async () => {
      menu.current?.hidePopover()
      if (alone) await navigate({ to: '/' })
      removeAuthor(client, post.user.id)
      await refresh(homesKey, profilesKey, blockedKey)
    },
  )
  return { remove, block }
}
