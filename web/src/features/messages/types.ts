import type { Media } from '~/features/media/types'
import type { Person } from '~/features/people/types'

export type Message = { id: string; client_id: string | null; conversation_id: string; body: string | null; created_at: string; user: Person; media: Media[] }

export type Participant = Person & { last_read_message_id: string | null }

export type Conversation = {
  id: string
  kind: string
  title: string | null
  unread_count: number
  participants: Participant[]
  last_message: Message | null
}
