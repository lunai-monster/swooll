import type { Person } from '~/features/people/types'

export type Notification = {
  id: string
  kind: 'follow' | 'respect' | 'comment' | 'remark_reply' | 'remark_mention'
  post_id: string | null
  circle_id: string | null
  remark_id: string | null
  read_at: string | null
  created_at: string
  actor: Person
}
