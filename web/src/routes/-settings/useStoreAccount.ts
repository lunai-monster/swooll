import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { sessionQuery } from '~/features/session/queries'
import type { Account } from '~/features/session/types'

export function useStoreAccount() {
  const client = useQueryClient()
  const router = useRouter()
  return async (account: Account) => {
    client.setQueryData(sessionQuery.queryKey, (session) => session && { ...session, account })
    await Promise.all([client.invalidateQueries({ queryKey: ['profile'] }), client.invalidateQueries({ queryKey: ['home'] })])
    await router.invalidate()
  }
}
