import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getCircles, getFloor, getTalk } from './floor.functions'
import { circlesKey, floorKey, talkKey } from './keys'

export const floorQuery = queryOptions({ queryKey: floorKey, queryFn: async () => unwrap(await getFloor()) })

export const circlesQuery = (term: string) =>
  queryOptions({ queryKey: [...circlesKey, term], queryFn: async () => unwrap(await getCircles({ data: term })) })

export const talkQuery = (id: string) =>
  queryOptions({ queryKey: talkKey(id), queryFn: async () => unwrap(await getTalk({ data: id })), retry: false })
