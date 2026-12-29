import { FormError } from '~/components/form/FormError'
import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'
import type { ApiError } from '~/lib/result'

type Props = {
  icon: 'trash' | 'ban'
  title: string
  body: string
  sure: string
  pending: boolean
  error: ApiError | null
  onSure: () => void
  onBack: () => void
}

export function Confirm({ icon, title, body, sure, pending, error, onSure, onBack }: Props) {
  const { t } = useSession()
  return (
    <div className="grid gap-3 p-3">
      <span className="pop grid size-12 place-items-center rounded-xl bg-danger/15 text-danger">
        <Icon name={icon} />
      </span>
      <div>
        <h3 className="title text-xl">{title}</h3>
        <p className="mt-1 text-pretty text-mute">{body}</p>
      </div>
      <FormError error={error} />
      <div className="mt-1 grid grid-cols-2 gap-2">
        <button type="button" autoFocus onClick={onBack} className="btn bg-line px-2 hover:bg-line/70">
          {t('post.cancel')}
        </button>
        <button type="button" aria-busy={pending} disabled={pending} onClick={onSure} className="btn bg-danger px-2 text-page hover:bg-danger/85">
          {sure}
        </button>
      </div>
    </div>
  )
}
