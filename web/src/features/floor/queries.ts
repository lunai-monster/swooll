import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getCircles, getFloor, getForum, getPinned, getTalk } from './floor.functions'
import { circlesKey, floorKey, forumKey, pinnedKey, talkKey } from './keys'
import type { Topic } from './topics'

export const floorQuery = queryOptions({ queryKey: floorKey, queryFn: async () => unwrap(await getFloor()) })

export const circlesQuery = (term: string) =>
  queryOptions({ queryKey: [...circlesKey, term], queryFn: async () => unwrap(await getCircles({ data: term })) })

export const talkQuery = (id: string) =>
  queryOptions({ queryKey: talkKey(id), queryFn: async () => unwrap(await getTalk({ data: id })), retry: false })

export const forumQuery = (topic: Topic) =>
  infiniteQueryOptions({
    queryKey: [...forumKey, topic],
    queryFn: async ({ pageParam }) => unwrap(await getForum({ data: { topic, cursor: pageParam } })),
    initialPageParam: '',
    getNextPageParam: (page) => page.next,
    select: ({ pages }) => pages.flatMap((page) => page.circles),
  })

export const pinnedQuery = queryOptions({ queryKey: pinnedKey, queryFn: async () => unwrap(await getPinned()) })
