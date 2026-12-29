import { useNavigate } from '@tanstack/react-router'
import { FormError } from '~/components/form/FormError'
import { Icon } from '~/components/Icon'
import { conversationsKey } from '~/features/messages/keys'
import { openConversation } from '~/features/messages/messages.functions'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'

export function MessageButton({ username }: { username: string }) {
  const { t } = useSession()
  const refresh = useRefresh()
  const navigate = useNavigate()
  const open = useAction(
    () => openConversation({ data: username }),
    async (conversation) => {
      await refresh(conversationsKey)
      await navigate({ to: '/messages/$id', params: { id: conversation.id } })
    },
  )
  return (
    <>
      <button type="button" aria-busy={open.pending} disabled={open.pending} onClick={() => open.run()} className="btn bg-page/80 hover:bg-page">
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
