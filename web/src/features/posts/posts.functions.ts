import { createServerFn } from '@tanstack/react-start'
import type { Visibility } from '~/lib/visibility'
import { call } from '~/server/backend.server'
import { segment, text, toggle, visibility } from '~/server/input'
import type { Reason } from './manage/reasons'
import type { Comment, Post } from './types'

export const getPost = createServerFn()
  .validator(segment)
  .handler(async ({ data: id }) => {
    const [post, comments] = await Promise.all([
      call<Post>(`/posts/${id}`),
      call<Comment[]>(`/posts/${id}/comments`),
    ])
    if (!post.ok) return post
    if (!comments.ok) return comments
    return { ok: true as const, data: { post: post.data, comments: comments.data } }
  })

export type NewPost = { body: string; visibility: Visibility; media_ids: string[]; workout_id?: string }

export const createPost = createServerFn({ method: 'POST' })
  .validator((data: NewPost) => ({
    body: text(data.body, 2000),
    visibility: visibility(data.visibility),
    media_ids: data.media_ids.slice(0, 10).map((id) => text(id)),
    ...(data.workout_id && { workout_id: text(data.workout_id) }),
  }))
  .handler(({ data }) => call<Post>('/posts', { method: 'POST', body: data }))

export type PostChange = { id: string; body?: string; visibility?: Visibility }

export const updatePost = createServerFn({ method: 'POST' })
  .validator((data: PostChange) => ({
    id: segment(data.id),
    change: {
      ...(data.body !== undefined && { body: text(data.body, 2000) }),
      ...(data.visibility && { visibility: visibility(data.visibility) }),
    },
  }))
  .handler(({ data }) => call<Post>(`/posts/${data.id}`, { method: 'PATCH', body: data.change }))

export const reportPost = createServerFn({ method: 'POST' })
  .validator((data: { id: string; reason: Reason }) => ({ id: text(data.id), reason: text(data.reason) }))
  .handler(({ data }) =>
    call<null>('/reports', { method: 'POST', body: { target_kind: 'post', target_id: data.id, reason: data.reason } }),
  )

export const deletePost = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<null>(`/posts/${id}`, { method: 'DELETE' }))

export const postComment = createServerFn({ method: 'POST' })
  .validator((data: { id: string; body: string }) => ({ id: segment(data.id), body: text(data.body, 1000) }))
  .handler(({ data }) => call<Comment>(`/posts/${data.id}/comments`, { method: 'POST', body: { body: data.body } }))

export const deleteComment = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<null>(`/comments/${id}`, { method: 'DELETE' }))

export const setRespect = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) =>
    call<{ respects_count: number; respected_by_me: boolean }>(`/posts/${data.id}/respect`, {
      method: data.active ? 'PUT' : 'DELETE',
    }),
  )
