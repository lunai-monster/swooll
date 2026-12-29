import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApiError, Result } from './result'
import { uuid } from './uuid'

export type Draft = { key: string; body: string; after: string; error: ApiError | null }

export function useOutbox<T>(send: (draft: Draft) => Promise<Result<T>>, sent: (data: T) => void) {
  const [drafts, setDrafts] = useState<Draft[]>([])
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const latest = useRef({ send, sent })
  useEffect(() => {
    latest.current = { send, sent }
  })

  const deliver = useCallback((draft: Draft) => {
    const { send, sent } = latest.current
    queue.current = queue.current.then(async () => {
      const result = await send(draft).catch((): Result<T> => ({ ok: false, error: { code: 'unreachable', message: '' } }))
      if (result.ok) {
        sent(result.data)
        setDrafts((all) => all.filter(({ key }) => key !== draft.key))
      } else setDrafts((all) => all.map((other) => (other.key === draft.key ? { ...other, error: result.error } : other)))
    })
  }, [])

  const submit = (body: string, after = '') => {
    const draft = { key: uuid(), body, after, error: null }
    setDrafts((all) => [...all, draft])
    deliver(draft)
  }
  const retry = (draft: Draft) => {
    setDrafts((all) => all.map((other) => (other.key === draft.key ? { ...other, error: null } : other)))
    deliver(draft)
  }
  return { drafts, submit, retry }
}
