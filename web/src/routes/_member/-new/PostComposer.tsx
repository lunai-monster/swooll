import { useNavigate } from '@tanstack/react-router'
import { VisibilityChoice } from '~/components/form/Choice'
import { FormError } from '~/components/form/FormError'
import { INPUT } from '~/components/form/input'
import { Attachments } from '~/features/posts/composer/Attachments'
import { MediaPicker } from '~/features/posts/composer/MediaPicker'
import { useComposer } from '~/features/posts/composer/useComposer'
import { useSession } from '~/features/session/useSession'

export function PostComposer() {
  const { t } = useSession()
  const navigate = useNavigate()
  const composer = useComposer((post) => navigate({ to: '/p/$id', params: { id: post.id } }))
  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)] gap-5 rounded-lg data-dropping:outline-2 data-dropping:outline-offset-8 data-dropping:outline-dashed data-dropping:outline-glow"
      {...composer.form}
    >
      <textarea
        aria-label={t('create.body')}
        placeholder={t('create.body')}
        maxLength={2000}
        rows={6}
        value={composer.body}
        onChange={(event) => composer.setBody(event.target.value)}
        className={`${INPUT} resize-y py-3.5 text-xl/snug`}
      />
      {composer.body.length > 1800 && <p className="text-sm text-mute tabular-nums">{composer.body.length} / 2000</p>}
      <Attachments attachments={composer.attachments} onRemove={composer.detach} />
      <MediaPicker onPick={composer.attach} />
      <VisibilityChoice value={composer.visibility} onChange={composer.setVisibility} />
      <div className="empty:hidden">
        <FormError error={composer.error} />
      </div>
      <button type="submit" aria-busy={composer.pending} disabled={!composer.ready} className="btn btn-main min-h-13 text-lg">
        {composer.pending ? t('create.publishing') : t('create.publish')}
      </button>
    </form>
  )
}
