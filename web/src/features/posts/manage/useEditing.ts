import { useState } from 'react'

const drafts = new Map<string, string>()

export const readEdit = (id: string) => drafts.get(id)
export const keepEdit = (id: string, body: string) => void drafts.set(id, body)

export function useEditing(id: string, body: string | null) {
  const [editing, setEditing] = useState(() => drafts.has(id))
  return {
    editing,
    start: () => {
      drafts.set(id, body ?? '')
      setEditing(true)
    },
    stop: () => {
      drafts.delete(id)
      setEditing(false)
    },
  }
}
