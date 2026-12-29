import type { Person } from '~/features/people/types'

export type Account = Person & {
  email: string
  email_confirmed: boolean
  role: 'member' | 'moderator'
  bio: string | null
  locale: string | null
  unit_system: 'metric' | 'imperial'
  terms_accepted: boolean
}

export type Legal = { min_age: number; terms_url: string | null; privacy_url: string | null }
