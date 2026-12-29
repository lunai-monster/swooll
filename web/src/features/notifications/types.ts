import type { Person } from '~/features/people/types'

export type Notification = {
  id: string
  kind: 'follow' | 'respect' | 'comment'
  post_id: string | null
  read_at: string | null
  created_at: string
  actor: Person
}
