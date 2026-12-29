import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getPost } from './functions'

export const postQuery = (id: string) =>
  queryOptions({
    queryKey: ['post', id],
    queryFn: async () => unwrap(await getPost({ data: id })),
    retry: false,
  })
