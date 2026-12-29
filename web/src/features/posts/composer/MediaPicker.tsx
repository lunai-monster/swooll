import { Icon } from '~/components/Icon'
import { ACCEPT } from '~/features/media/upload'
import { useSession } from '~/features/session/useSession'

export function MediaPicker({ onPick, labelClassName = '' }: { onPick: (files: File[]) => void; labelClassName?: string }) {
  const { t } = useSession()
  return (
    <label className="btn btn-soft shrink-0 max-sm:px-3.5 justify-self-start has-focus-visible:outline-2 has-focus-visible:outline-glow">
      <Icon name="photo" />
      <span className={labelClassName}>{t('create.media')}</span>
      <input
        type="file"
        multiple
        accept={ACCEPT}
        className="sr-only"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = ''
          onPick(files)
        }}
      />
    </label>
  )
}
