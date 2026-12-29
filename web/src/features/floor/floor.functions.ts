import { createServerFn } from '@tanstack/react-start'
import type { Reason } from '~/features/posts/manage/reasons'
import { call } from '~/server/backend.server'
import { segment, text } from '~/server/input'
import type { Circle, Remark } from './types'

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
  .validator((data: { id: string; body: string; client_id: string }) => ({
    id: segment(data.id),
    body: text(data.body, 1000),
    client_id: text(data.client_id),
  }))
  .handler(({ data: { id, ...body } }) => call<Remark>(`/circles/${id}/remarks`, { method: 'POST', body }))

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
