import { FormError } from '~/components/form/FormError'
import { reportTalk, type Target } from '~/features/floor/floor.functions'
import { type Reason, REASONS } from '~/features/posts/manage/reasons'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'

const THANKS = 1800

export function Reasons({ target, onDone }: { target: Target; onDone: () => void }) {
  const { t } = useSession()
  const report = useAction(
    (reason: Reason) => reportTalk({ data: { ...target, reason } }),
    () => setTimeout(onDone, THANKS),
  )
  if (report.done)
    return (
      <p role="status" className="drop px-3 py-2 font-medium text-glow">
        {t('post.reported')}
      </p>
    )
  return (
    <div className="drop px-3 pb-3">
      <p className="pb-2 text-sm text-mute">{t('post.reportTitle')}</p>
      <div className="flex flex-wrap gap-1.5">
        {REASONS.map((reason) => (
          <button key={reason} type="button" disabled={report.pending} onClick={() => report.run(reason)} className="press min-h-9 rounded-lg bg-page/50 px-3 text-sm font-medium hover:bg-line">
            {t(`report.${reason}`)}
          </button>
        ))}
      </div>
      <FormError error={report.error} />
    </div>
  )
}
