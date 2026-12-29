import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getGym, getGyms } from './gyms.functions'
import { gymKey, gymSearchKey } from './keys'

export const gymsQuery = (term: string) =>
  queryOptions({
    queryKey: gymSearchKey(term),
    queryFn: async () => unwrap(await getGyms({ data: term })),
    placeholderData: keepPreviousData,
  })

export const gymQuery = (id: string) =>
  queryOptions({
    queryKey: gymKey(id),
    queryFn: async () => unwrap(await getGym({ data: id })),
    retry: false,
  })
