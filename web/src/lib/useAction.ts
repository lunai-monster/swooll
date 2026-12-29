import { useMutation } from '@tanstack/react-query'
import { failureOf, type Result } from './result'

export function useAction<I = void, O = unknown>(
  send: (input: I) => Promise<Result<O>>,
  done?: (data: O, input: I) => unknown,
) {
  const mutation = useMutation({
    mutationFn: send,
    onSuccess: (result, input) => (result.ok ? done?.(result.data, input) : undefined),
  })
  const error = failureOf(mutation)
  return { run: mutation.mutate, pending: mutation.isPending, sending: mutation.isPending ? mutation.variables : undefined, done: mutation.data?.ok === true, error }
}
