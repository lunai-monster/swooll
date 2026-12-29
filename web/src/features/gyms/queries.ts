import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getGym, getGyms } from './functions'

export const gymsQuery = (term: string) =>
  queryOptions({
    queryKey: ['gyms', term],
    queryFn: async () => unwrap(await getGyms({ data: term })),
    placeholderData: keepPreviousData,
  })

export const gymQuery = (id: string) =>
  queryOptions({
    queryKey: ['gym', id],
    queryFn: async () => unwrap(await getGym({ data: id })),
    retry: false,
  })
