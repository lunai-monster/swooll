import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { FormError } from '~/components/form/FormError'
import { createPost } from '~/features/posts/functions'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'

export function Share({ id }: { id: string }) {
  const { t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const share = useAction(
    () => createPost({ data: { body: '', visibility: 'public', media_ids: [], workout_id: id } }),
    async (post) => {
      await client.invalidateQueries({ queryKey: ['home'] })
      await navigate({ to: '/p/$id', params: { id: post.id } })
    },
  )
  return (
    <div className="grid gap-3">
      <FormError error={share.error} />
      <button type="button" disabled={share.pending} onClick={() => share.run()} className="btn btn-main min-h-13 text-lg">
        {t('log.share')}
      </button>
    </div>
  )
}
