import { type QueryKey, useMutation } from '@tanstack/react-query'
import type { Result } from './result'
import { useRefresh } from './useRefresh'

export function useToggle(current: boolean, send: (active: boolean) => Promise<Result<unknown>>, affected: QueryKey[]) {
  const refresh = useRefresh()
  const mutation = useMutation({
    mutationFn: async (active: boolean) => {
      const result = await send(active)
      if (!result.ok) throw new Error(result.error.code)
    },
    onSettled: () => refresh(...affected),
  })
  return {
    active: mutation.isPending ? mutation.variables : current,
    pending: mutation.isPending,
    toggle: () => mutation.mutate(!current),
  }
}
