import { createServerFn } from '@tanstack/react-start'
import type { Post } from '~/features/posts/types'
import type { Workout } from '~/features/workouts/types'
import { call } from '~/server/backend.server'
import { segment } from '~/server/input'

export type HomeCursor = { after: string; suggested: boolean } | null

export const getHome = createServerFn()
  .validator((data: { explore: boolean; cursor: HomeCursor }) => ({
    explore: data.explore === true,
    after: data.cursor ? segment(data.cursor.after) : null,
    suggested: data.cursor?.suggested === true,
  }))
  .handler(async ({ data: { explore, after, suggested } }) => {
    const page = (path: string) => call<Post[]>(after ? `${path}?cursor=${after}` : path)
    const [own, live] = await Promise.all([
      page(explore || suggested ? '/explore' : '/feed'),
      after ? { ok: true as const, data: [] } : call<Workout[]>('/live'),
    ])
    if (!own.ok) return own
    if (!live.ok) return live
    const lonely = suggested || (!explore && !after && own.data.length === 0)
    const posts = lonely && !suggested ? await page('/explore') : own
    if (!posts.ok) return posts
    const cursor: HomeCursor = posts.next ? { after: posts.next, suggested: lonely } : null
    return { ok: true as const, data: { posts: posts.data, live: live.data, suggested: lonely, cursor } }
  })
