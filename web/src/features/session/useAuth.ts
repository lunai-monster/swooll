import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import type { ApiError, Result } from '~/lib/result'

const OFFLINE: ApiError = { code: 'unreachable', message: '' }

export function useAuth<T>(send: (values: T) => Promise<Result<{ username: string }>>) {
  const client = useQueryClient()
  const router = useRouter()
  const mutation = useMutation({
    mutationFn: (values: T) => send(values),
    onSuccess: async (result) => {
      if (!result.ok) return
      await client.resetQueries()
      await router.invalidate()
      await router.navigate({ to: '/@{$username}', params: { username: result.data.username }, replace: true })
    },
  })
  const error = mutation.isError ? OFFLINE : mutation.data?.ok === false ? mutation.data.error : null
  return { submit: mutation.mutate, pending: mutation.isPending || mutation.data?.ok === true, error }
}
