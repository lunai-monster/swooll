import { createServerFn } from '@tanstack/react-start'
import { call } from '~/server/backend.server'
import { segment, toggle } from '~/server/input'
import type { Checkin, Gym } from './types'

export const getGyms = createServerFn()
  .validator(segment)
  .handler(({ data: term }) => call<Gym[]>(`/gyms?limit=50&q=${term}`))

export const getGym = createServerFn()
  .validator(segment)
  .handler(async ({ data: id }) => {
    const [gym, checkins] = await Promise.all([call<Gym>(`/gyms/${id}`), call<Checkin[]>(`/gyms/${id}/checkins`)])
    if (!gym.ok) return gym
    if (!checkins.ok) return checkins
    return { ok: true as const, data: { gym: gym.data, checkins: checkins.data } }
  })

export const setCheckin = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) =>
    data.active
      ? call<Checkin | null>(`/gyms/${data.id}/checkins`, { method: 'POST', body: {} })
      : call<Checkin | null>('/me/checkin', { method: 'DELETE' }),
  )
