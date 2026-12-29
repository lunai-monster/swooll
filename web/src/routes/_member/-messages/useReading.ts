import { useEffect } from 'react'
import { conversationsKey } from '~/features/messages/keys'
import { readThread } from '~/features/messages/messages.functions'
import { useRefresh } from '~/lib/useRefresh'

export function useReading(id: string, last: string | undefined) {
  const refresh = useRefresh()
  useEffect(() => {
    if (!last) return
    const read = () => {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', read)
      void readThread({ data: { id, message: last } })
        .then(() => refresh(conversationsKey))
        .catch(() => {})
    }
    document.addEventListener('visibilitychange', read)
    read()
    return () => document.removeEventListener('visibilitychange', read)
  }, [id, last])
}
