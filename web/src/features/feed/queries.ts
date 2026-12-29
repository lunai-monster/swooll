import { infiniteQueryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getHome, type HomeCursor } from './functions'

export const homeQuery = (explore: boolean) =>
  infiniteQueryOptions({
    queryKey: ['home', explore],
    queryFn: async ({ pageParam }) => unwrap(await getHome({ data: { explore, cursor: pageParam } })),
    initialPageParam: null as HomeCursor,
    getNextPageParam: (page) => page.cursor,
    refetchInterval: 60_000,
    select: ({ pages }) => ({
      posts: [...new Map(pages.flatMap((page) => page.posts).map((post) => [post.id, post])).values()],
      live: pages[0]?.live ?? [],
      suggested: pages[0]?.suggested ?? false,
    }),
  })
