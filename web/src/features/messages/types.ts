import type { Media } from '~/features/media/types'
import type { Person } from '~/features/people/types'

export type Message = { id: string; conversation_id: string; body: string | null; created_at: string; user: Person; media: Media[] }

export type Conversation = {
  id: string
  kind: string
  title: string | null
  unread_count: number
  participants: Person[]
  last_message: Message | null
}
