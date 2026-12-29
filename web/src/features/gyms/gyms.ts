import { hash } from '~/lib/hash'
import type { Gym } from './types'

export const byActivity = (gyms: Gym[]) => gyms.toSorted((a, b) => b.active_count - a.active_count)

export const placeOf = (gym: Gym) => [gym.city, gym.region].filter(Boolean).join(', ')

export const spotOf = (id: string) => {
  const code = hash(id)
  return [0.7 + (code % 16) / 100, 0.66 + ((code >>> 5) % 18) / 100] as const
}
