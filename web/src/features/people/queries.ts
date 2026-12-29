import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getPeople, getProfile } from './functions'

export const profileQuery = (username: string) =>
  queryOptions({
    queryKey: ['profile', username],
    queryFn: async () => unwrap(await getProfile({ data: username })),
    retry: false,
  })

export const peopleQuery = (term: string) =>
  queryOptions({
    queryKey: ['people', term],
    queryFn: async () => unwrap(await getPeople({ data: term })),
    enabled: term.length > 0,
    placeholderData: keepPreviousData,
  })
