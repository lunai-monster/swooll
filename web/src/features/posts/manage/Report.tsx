import { FormError } from '~/components/form/FormError'
import { Icon } from '~/components/Icon'
import { reportPost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { type Reason, REASONS } from './reasons'

export function Report({ post, onBack }: { post: Post; onBack: () => void }) {
  const { t } = useSession()
  const report = useAction((reason: Reason) => reportPost({ data: { id: post.id, reason } }))
  if (report.done)
    return (
      <div role="status" className="grid justify-items-center gap-3 px-4 py-6 text-center">
        <span className="pop grid size-14 place-items-center rounded-2xl bg-glow text-page">
          <Icon name="check" className="size-7" />
        </span>
        <h3 className="title text-xl">{t('post.reported')}</h3>
        <p className="text-pretty text-mute">{t('post.reportedBody', { name: post.user.name })}</p>
      </div>
    )
  return (
    <div>
      <header className="flex items-center gap-1">
        <button type="button" autoFocus aria-label={t('post.back')} onClick={onBack} className="press grid size-11 place-items-center rounded-lg hover:bg-line">
          <Icon name="back" className="size-5" />
        </button>
        <h3 className="title text-lg">{t('post.reportTitle')}</h3>
      </header>
      <FormError error={report.error} />
      <ul aria-busy={report.pending}>
        {REASONS.map((reason) => (
          <li key={reason}>
            <button
              type="button"
              disabled={report.pending}
              onClick={() => report.run(reason)}
              className="press flex min-h-11 w-full items-center rounded-lg px-3 text-left font-medium hover:bg-line disabled:opacity-60"
            >
              {t(`report.${reason}`)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
