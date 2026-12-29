import { createServerFn } from '@tanstack/react-start'
import type { Reason } from '~/features/posts/manage/reasons'
import type { Workout } from '~/features/workouts/types'
import { call } from '~/server/backend.server'
import type { Result } from '~/lib/result'
import { amount, segment, text, toggle } from '~/server/input'
import { type Topic, topicOf } from './topics'
import type { Circle, Poll, Reaction, Remark, Seen } from './types'

const PAGE = 40
const DEEPEST = 12

export const getFloor = createServerFn().handler(() => call<Circle[]>('/floor'))

export const getCircles = createServerFn()
  .validator((term: string) => segment(term))
  .handler(({ data: term }) => call<Circle[]>(`/circles?limit=50&q=${term}`))

export const getForum = createServerFn()
  .validator((data: { topic: Topic; cursor: string }) => ({ topic: topicOf(data.topic), cursor: data.cursor && segment(data.cursor) }))
  .handler(async ({ data: { topic, cursor } }) => {
    const page = await call<Circle[]>(`/circles?limit=30${topic ? `&topic=${topic}` : ''}${cursor ? `&cursor=${cursor}` : ''}`)
    return page.ok ? { ok: true as const, data: { circles: page.data, next: page.next ?? null } } : page
  })

export const getPinned = createServerFn().handler(() => call<Circle[]>('/circles?limit=50&pinned=true'))

export const pinCircle = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) => call<null>(`/moderation/circles/${data.id}/pin`, { method: data.active ? 'PUT' : 'DELETE' }))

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

export const getUntil = createServerFn()
  .validator((data: { id: string; cursor: string; target: string }) => ({ id: segment(data.id), cursor: segment(data.cursor), target: segment(data.target) }))
  .handler(async ({ data: { id, cursor, target } }) => {
    const remarks: Remark[] = []
    let next: string | null = cursor
    for (let turn = 0; turn < DEEPEST && next && next > target; turn++) {
      const page: Result<Remark[]> = await call<Remark[]>(`/circles/${id}/remarks?limit=50&cursor=${next}`)
      if (!page.ok) return page
      remarks.push(...page.data)
      next = page.next ?? null
    }
    return { ok: true as const, data: { remarks, next } }
  })

export const findRemarks = createServerFn()
  .validator((data: { id: string; term: string }) => ({ id: segment(data.id), term: segment(data.term) }))
  .handler(({ data: { id, term } }) => call<Remark[]>(`/circles/${id}/remarks?limit=50&q=${term}`))

export const getShareable = createServerFn()
  .validator(segment)
  .handler(async ({ data: username }) => {
    const page = await call<Workout[]>(`/users/${username}/workouts?limit=20`)
    return page.ok ? { ok: true as const, data: page.data.filter(({ visibility }) => visibility === 'public') } : page
  })

export const castVote = createServerFn({ method: 'POST' })
  .validator((data: { id: string; choice: number | null }) => ({ id: segment(data.id), choice: data.choice === null ? null : amount(data.choice) }))
  .handler(({ data: { id, choice } }) =>
    call<{ poll: Poll }>(`/remarks/${id}/vote`, choice === null ? { method: 'DELETE' } : { method: 'PUT', body: { choice } }),
  )

export const openCircle = createServerFn({ method: 'POST' })
  .validator((data: { title: string; topic: Topic; body: string; origin_id?: string }) => ({
    words: text(data.body, 2000),
    circle: {
      title: text(data.title, 80),
      topic: topicOf(data.topic),
      ...(data.origin_id && { origin_id: text(data.origin_id) }),
    },
  }))
  .handler(async ({ data: { circle, words } }) => {
    const opened = await call<Circle>('/circles', { method: 'POST', body: circle })
    if (!opened.ok) return opened
    const said = words ? await call<Remark>(`/circles/${opened.data.id}/remarks`, { method: 'POST', body: { body: words } }) : null
    const latest = said?.ok ? await call<Circle>(`/circles/${opened.data.id}`) : opened
    return { ok: true as const, data: { circle: latest.ok ? latest.data : opened.data, unsaid: said?.ok === false } }
  })

export const closeCircle = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<null>(`/circles/${id}`, { method: 'DELETE' }))

export const speak = createServerFn({ method: 'POST' })
  .validator((data: { id: string; body: string; client_id: string; media_ids: string[]; choices: string[]; workout_id?: string; reply_to_id?: string }) => ({
    id: segment(data.id),
    body: text(data.body, 2000),
    client_id: text(data.client_id),
    media_ids: data.media_ids.slice(0, 10).map((id) => text(id)),
    choices: data.choices.slice(0, 6).map((choice) => text(choice, 80)),
    ...(data.workout_id && { workout_id: text(data.workout_id) }),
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
