import { type QueryKey, useQueryClient } from '@tanstack/react-query'

export function useRefresh() {
  const client = useQueryClient()
  return (...keys: QueryKey[]) => Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })))
}
