import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getLegal, getSession } from './functions'

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: () => getSession(),
  staleTime: Infinity,
})

export const legalQuery = queryOptions({
  queryKey: ['legal'],
  queryFn: async () => unwrap(await getLegal()),
  staleTime: Infinity,
})
