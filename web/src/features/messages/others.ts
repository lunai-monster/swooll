import type { Conversation } from './types'

export const others = (conversation: Conversation, me: string | undefined) =>
  conversation.participants.filter(({ id }) => id !== me)
