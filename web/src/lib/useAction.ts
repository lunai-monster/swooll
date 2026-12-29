import { useMutation } from '@tanstack/react-query'
import type { ApiError, Result } from './result'

const OFFLINE: ApiError = { code: 'unreachable', message: '' }

export function useAction<I = void, O = unknown>(
  send: (input: I) => Promise<Result<O>>,
  done?: (data: O, input: I) => unknown,
) {
  const mutation = useMutation({
    mutationFn: send,
    onSuccess: (result, input) => (result.ok ? done?.(result.data, input) : undefined),
  })
  const error = mutation.isError ? OFFLINE : mutation.data?.ok === false ? mutation.data.error : null
  return { run: mutation.mutate, pending: mutation.isPending, done: mutation.data?.ok === true, error }
}
