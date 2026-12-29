import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { legalKey, sessionKey } from './keys'
import { getLegal, getSession } from './session.functions'

export const sessionQuery = queryOptions({
  queryKey: sessionKey,
  queryFn: () => getSession(),
  staleTime: Infinity,
})

export const legalQuery = queryOptions({
  queryKey: legalKey,
  queryFn: async () => unwrap(await getLegal()),
  staleTime: Infinity,
})
