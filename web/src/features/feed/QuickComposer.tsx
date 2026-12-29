import { FormError } from '~/components/form/FormError'
import { Attachments } from '~/features/posts/composer/Attachments'
import { MediaPicker } from '~/features/posts/composer/MediaPicker'
import { useComposer } from '~/features/posts/composer/useComposer'
import { useSession } from '~/features/session/useSession'
import { VISIBILITIES, type Visibility } from '~/lib/visibility'

const LAYOUTS = {
  row: {
    form: 'xl:grid-cols-[minmax(0,1fr)_auto]',
    attachments: 'xl:col-span-2 xl:grid-cols-8',
    error: 'xl:col-span-2',
    controls: 'xl:col-start-2 xl:row-start-1',
  },
  stack: { form: '', attachments: '', error: '', controls: '' },
}

export type Layout = keyof typeof LAYOUTS

export function QuickComposer({ layout }: { layout: Layout }) {
  const { t } = useSession()
  const composer = useComposer()
  const style = LAYOUTS[layout]
  return (
    <form
      className={`grid grid-cols-[minmax(0,1fr)] gap-3 ${style.form}`}
      onSubmit={(event) => {
        event.preventDefault()
        composer.publish()
      }}
    >
      <textarea
        aria-label={t('create.body')}
        placeholder={t('create.body')}
        maxLength={2000}
        rows={1}
        value={composer.body}
        onChange={(event) => composer.setBody(event.target.value)}
        className="field-sizing-content max-h-72 w-full resize-none bg-transparent py-2 text-xl/normal prose outline-none placeholder:text-mute"
      />
      <Attachments attachments={composer.attachments} onRemove={composer.detach} className={style.attachments} />
      <div className={`empty:hidden ${style.error}`}>
        <FormError error={composer.error} />
      </div>
      <div className={`flex items-center gap-2 ${style.controls}`}>
        <MediaPicker onPick={composer.attach} labelClassName="max-sm:sr-only" />
        <select
          aria-label={t('create.who')}
          value={composer.visibility}
          onChange={(event) => composer.setVisibility(event.target.value as Visibility)}
          className="h-11 min-w-0 rounded-lg max-sm:flex-1 bg-soft px-3 font-semibold"
        >
          {VISIBILITIES.map((key) => (
            <option key={key} value={key}>
              {t(`privacy.${key}`)}
            </option>
          ))}
        </select>
        <button type="submit" aria-busy={composer.pending} disabled={!composer.ready} className="btn btn-main ml-auto max-sm:px-3.5">
          {composer.pending ? t('create.publishing') : t('create.publish')}
        </button>
      </div>
    </form>
  )
}
