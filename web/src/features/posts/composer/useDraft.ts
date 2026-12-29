import { useCallback, useEffect, useState } from 'react'

const attempt = <T,>(action: () => T) => {
  try {
    return action()
  } catch {
    return null
  }
}

export function useDraft(owner: string | undefined) {
  const key = `swooll.draft.${owner}`
  const [body, setBody] = useState('')
  useEffect(() => {
    const saved = attempt(() => localStorage.getItem(key))
    if (saved) setBody((typed) => typed || saved)
  }, [key])
  const write = useCallback(
    (text: string) => {
      setBody(text)
      attempt(() => (text ? localStorage.setItem(key, text) : localStorage.removeItem(key)))
    },
    [key],
  )
  const forget = useCallback(() => attempt(() => localStorage.removeItem(key)), [key])
  return { body, write, forget }
}
