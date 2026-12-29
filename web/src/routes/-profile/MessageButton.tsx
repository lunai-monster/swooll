import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { FormError } from '~/components/form/FormError'
import { Icon } from '~/components/Icon'
import { openConversation } from '~/features/messages/functions'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'

export function MessageButton({ username }: { username: string }) {
  const { t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const open = useAction(
    () => openConversation({ data: username }),
    async (conversation) => {
      await client.invalidateQueries({ queryKey: ['conversations'] })
      await navigate({ to: '/messages/$id', params: { id: conversation.id } })
    },
  )
  return (
    <>
      <button type="button" disabled={open.pending} onClick={() => open.run()} className="btn bg-page/80 hover:bg-page">
        <Icon name="comment" className="size-5" />
        {t('profile.message')}
      </button>
      {open.error && (
        <div className="rounded-lg bg-page">
          <FormError error={open.error} />
        </div>
      )}
    </>
  )
}
