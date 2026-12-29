import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getLegal, getSession } from './functions'
import { legalKey, sessionKey } from './keys'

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
