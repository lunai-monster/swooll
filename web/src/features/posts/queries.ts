import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getPost } from './functions'
import { postKey } from './keys'

export const postQuery = (id: string) =>
  queryOptions({
    queryKey: postKey(id),
    queryFn: async () => unwrap(await getPost({ data: id })),
    retry: false,
  })
