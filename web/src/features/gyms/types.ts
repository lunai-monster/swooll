import type { Person } from '~/features/people/types'

export type Gym = { id: string; name: string; city: string; region: string | null; country: string; active_count: number }
export type Checkin = { id: string; created_at: string; expires_at: string; user: Person }
