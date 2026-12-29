import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { blockedKey, peopleKey, profileKey } from './keys'
import { getBlocked, getPeople, getProfile } from './people.functions'

export const profileQuery = (username: string) =>
  queryOptions({
    queryKey: profileKey(username),
    queryFn: async () => unwrap(await getProfile({ data: username })),
    retry: false,
  })

export const blockedQuery = queryOptions({ queryKey: blockedKey, queryFn: async () => unwrap(await getBlocked()) })

export const peopleQuery = (term: string) =>
  queryOptions({
    queryKey: peopleKey(term),
    queryFn: async () => unwrap(await getPeople({ data: term })),
    enabled: term.length > 0,
    placeholderData: keepPreviousData,
  })
