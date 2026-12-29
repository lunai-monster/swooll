import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApiError, Result } from './result'
import { uuid } from './uuid'

export type Draft<E = never> = { key: string; body: string; after: string; extra?: E; error: ApiError | null }

export function useOutbox<T, E = never>(send: (draft: Draft<E>) => Promise<Result<T>>, sent: (data: T) => void) {
  const [drafts, setDrafts] = useState<Draft<E>[]>([])
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const latest = useRef({ send, sent })
  useEffect(() => {
    latest.current = { send, sent }
  })

  const deliver = useCallback((draft: Draft<E>) => {
    const { send, sent } = latest.current
    queue.current = queue.current.then(async () => {
      const result = await send(draft).catch((): Result<T> => ({ ok: false, error: { code: 'unreachable', message: '' } }))
      if (result.ok) {
        sent(result.data)
        setDrafts((all) => all.filter(({ key }) => key !== draft.key))
      } else setDrafts((all) => all.map((other) => (other.key === draft.key ? { ...other, error: result.error } : other)))
    })
  }, [])

  const submit = (body: string, after = '', extra?: E) => {
    const draft: Draft<E> = { key: uuid(), body, after, extra, error: null }
    setDrafts((all) => [...all, draft])
    deliver(draft)
  }
  const retry = (draft: Draft<E>) => {
    setDrafts((all) => all.map((other) => (other.key === draft.key ? { ...other, error: null } : other)))
    deliver(draft)
  }
  return { drafts, submit, retry }
}
