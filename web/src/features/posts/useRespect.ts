import { useMutation, useQueryClient } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { patchPost } from './cache'
import { respectKey } from './keys'
import { setRespect } from './posts.functions'

export function useRespect(id: string) {
  const client = useQueryClient()
  const show = (active: boolean) =>
    patchPost(client, id, (post) => ({ respected_by_me: active, respects_count: Math.max(0, post.respects_count + (active ? 1 : -1)) }))
  const mutation = useMutation({
    mutationKey: respectKey(id),
    scope: { id: `respect-${id}` },
    mutationFn: async (active: boolean) => unwrap(await setRespect({ data: { id, active } })),
    onMutate: show,
    onError: (_error, active) => show(!active),
    onSuccess: (state) => {
      if (client.isMutating({ mutationKey: respectKey(id) }) === 1) patchPost(client, id, () => state)
    },
  })
  return mutation.mutate
}
