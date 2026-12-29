import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { homesKey } from '~/features/feed/keys'
import { profilesKey } from '~/features/people/keys'
import { sessionQuery } from '~/features/session/queries'
import type { Account } from '~/features/session/types'
import { useRefresh } from '~/lib/useRefresh'

export function useStoreAccount() {
  const client = useQueryClient()
  const refresh = useRefresh()
  const router = useRouter()
  return async (account: Account) => {
    client.setQueryData(sessionQuery.queryKey, (session) => session && { ...session, account })
    await refresh(profilesKey, homesKey)
    await router.invalidate()
  }
}
