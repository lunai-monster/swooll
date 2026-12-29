import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { postKey } from './keys'
import { getPost } from './posts.functions'

export const postQuery = (id: string) =>
  queryOptions({
    queryKey: postKey(id),
    queryFn: async () => unwrap(await getPost({ data: id })),
    retry: false,
  })
