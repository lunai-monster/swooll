import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useRouter } from '@tanstack/react-router'
import { failureOf, type Result } from '~/lib/result'

const guest = getRouteApi('/_guest')

export function useAuth<T>(send: (values: T) => Promise<Result<{ username: string }>>) {
  const client = useQueryClient()
  const router = useRouter()
  const { redirect } = guest.useSearch()
  const mutation = useMutation({
    mutationFn: (values: T) => send(values),
    onSuccess: async (result) => {
      if (!result.ok) return
      await client.resetQueries()
      await router.invalidate()
      if (redirect) return router.history.replace(redirect)
      await router.navigate({ to: '/@{$username}', params: { username: result.data.username }, replace: true })
    },
  })
  const error = failureOf(mutation)
  return { submit: mutation.mutate, pending: mutation.isPending || mutation.data?.ok === true, error }
}
