import type { Gym } from './types'

export const byActivity = (gyms: Gym[]) => gyms.toSorted((a, b) => b.active_count - a.active_count)

export const placeOf = (gym: Gym) => [gym.city, gym.region].filter(Boolean).join(', ')
