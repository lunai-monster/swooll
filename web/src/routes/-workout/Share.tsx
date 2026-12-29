import { useNavigate } from '@tanstack/react-router'
import { FormError } from '~/components/form/FormError'
import { homesKey } from '~/features/feed/keys'
import { createPost } from '~/features/posts/posts.functions'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'

export function Share({ id }: { id: string }) {
  const { t } = useSession()
  const refresh = useRefresh()
  const navigate = useNavigate()
  const share = useAction(
    () => createPost({ data: { body: '', visibility: 'public', media_ids: [], workout_id: id } }),
    async (post) => {
      await refresh(homesKey)
      await navigate({ to: '/p/$id', params: { id: post.id } })
    },
  )
  return (
    <div className="grid gap-3">
      <FormError error={share.error} />
      <button type="button" aria-busy={share.pending} disabled={share.pending} onClick={() => share.run()} className="btn btn-main min-h-13 text-lg">
        {t('log.share')}
      </button>
    </div>
  )
}
