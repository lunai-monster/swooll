import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { addMessage, markSeen, removeMessage } from '~/features/messages/cache'
import { conversationsKey, threadKey } from '~/features/messages/keys'
import { applyDiff, type PresenceDiff, type PresenceState, type Roster, rosterOf } from '~/features/messages/presence'
import type { Message, Participant } from '~/features/messages/types'
import { useChannel } from '~/lib/channel/useChannel'
import { useTyping } from '~/lib/channel/useTyping'
import { useRefresh } from '~/lib/useRefresh'

export function useChat(id: string, people: Participant[]) {
  const client = useQueryClient()
  const refresh = useRefresh()
  const [roster, setRoster] = useState<Roster>({})
  const { typing, note, forget, announce } = useTyping()
  const { connected, push } = useChannel(`chat:${id}`, {
    onJoin: () => void refresh(threadKey(id), conversationsKey),
    on: {
      presence_state: (state: PresenceState) => setRoster(rosterOf(state)),
      presence_diff: (diff: PresenceDiff) => setRoster((all) => applyDiff(all, diff)),
      'message.created': ({ message }: { message: Message }) => {
        forget(message.user.id)
        addMessage(client, message)
      },
      'message.deleted': (gone: { id: string }) => removeMessage(client, id, gone.id),
      'message.read': (seen: { user_id: string; last_read_message_id: string }) =>
        markSeen(client, id, seen.user_id, seen.last_read_message_id),
      typing: ({ user_id, typing }: { user_id: string; typing: boolean }) => {
        const person = people.find((person) => person.id === user_id)
        if (person && typing) note(person.id, person.name)
        else forget(user_id)
      },
    },
  })
  return {
    typing,
    online: connected && people.some((person) => roster[person.id]),
    announce: () => announce(() => push('typing', { typing: true })),
  }
}
