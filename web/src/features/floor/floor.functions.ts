import { createServerFn } from '@tanstack/react-start'
import type { Reason } from '~/features/posts/manage/reasons'
import { call } from '~/server/backend.server'
import { segment, text, toggle } from '~/server/input'
import type { Circle, Reaction, Remark, Seen } from './types'

const PAGE = 40

export const getFloor = createServerFn().handler(() => call<Circle[]>('/floor'))

export const getCircles = createServerFn()
  .validator((term: string) => segment(term))
  .handler(({ data: term }) => call<Circle[]>(`/circles?limit=50&q=${term}`))

export const getTalk = createServerFn()
  .validator(segment)
  .handler(async ({ data: id }) => {
    const [circle, remarks] = await Promise.all([
      call<Circle>(`/circles/${id}`),
      call<Remark[]>(`/circles/${id}/remarks?limit=${PAGE}`),
    ])
    if (!circle.ok) return circle
    if (!remarks.ok) return remarks
    return { ok: true as const, data: { circle: circle.data, remarks: remarks.data.reverse(), older: remarks.next ?? null } }
  })

export const getOlder = createServerFn()
  .validator((data: { id: string; cursor: string }) => ({ id: segment(data.id), cursor: segment(data.cursor) }))
  .handler(async ({ data }) => {
    const page = await call<Remark[]>(`/circles/${data.id}/remarks?limit=${PAGE}&cursor=${data.cursor}`)
    return page.ok ? { ok: true as const, data: { remarks: page.data, next: page.next ?? null } } : page
  })

export const openCircle = createServerFn({ method: 'POST' })
  .validator((data: { title: string; origin_id?: string }) => ({
    title: text(data.title, 80),
    ...(data.origin_id && { origin_id: text(data.origin_id) }),
  }))
  .handler(({ data }) => call<Circle>('/circles', { method: 'POST', body: data }))

export const closeCircle = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<null>(`/circles/${id}`, { method: 'DELETE' }))

export const speak = createServerFn({ method: 'POST' })
  .validator((data: { id: string; body: string; client_id: string; media_ids: string[]; reply_to_id?: string }) => ({
    id: segment(data.id),
    body: text(data.body, 2000),
    client_id: text(data.client_id),
    media_ids: data.media_ids.slice(0, 10).map((id) => text(id)),
    ...(data.reply_to_id && { reply_to_id: text(data.reply_to_id) }),
  }))
  .handler(({ data: { id, ...body } }) => call<Remark>(`/circles/${id}/remarks`, { method: 'POST', body }))

export const editRemark = createServerFn({ method: 'POST' })
  .validator((data: { id: string; body: string }) => ({ id: segment(data.id), body: text(data.body, 2000) }))
  .handler(({ data }) => call<Remark>(`/remarks/${data.id}`, { method: 'PATCH', body: { body: data.body } }))

export const reactTo = createServerFn({ method: 'POST' })
  .validator((data: { id: string; emoji: string; active: boolean }) => ({ ...toggle(data), emoji: segment(data.emoji) }))
  .handler(({ data }) =>
    call<{ reactions: Reaction[] }>(`/remarks/${data.id}/reactions/${data.emoji}`, { method: data.active ? 'PUT' : 'DELETE' }),
  )

export const seeCircle = createServerFn({ method: 'POST' })
  .validator((data: { id: string; remark_id?: string }) => ({
    id: segment(data.id),
    body: data.remark_id ? { remark_id: text(data.remark_id) } : {},
  }))
  .handler(({ data }) => call<Seen>(`/circles/${data.id}/read`, { method: 'PUT', body: data.body }))

export const deleteRemark = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<null>(`/remarks/${id}`, { method: 'DELETE' }))

export type Target = { kind: 'remark' | 'circle'; id: string }

export const reportTalk = createServerFn({ method: 'POST' })
  .validator((data: Target & { reason: Reason }) => ({
    target_kind: data.kind === 'circle' ? 'circle' : 'remark',
    target_id: text(data.id),
    reason: text(data.reason),
  }))
  .handler(({ data }) => call<null>('/reports', { method: 'POST', body: data }))
