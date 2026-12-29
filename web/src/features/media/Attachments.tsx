import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'
import type { Attachment } from './useAttachments'

type Props = { attachments: Attachment[]; onRemove: (attachment: Attachment) => void; className?: string }

export function Attachments({ attachments, onRemove, className = '' }: Props) {
  const { t } = useSession()
  if (attachments.length === 0) return null
  return (
    <ul className={`grid grid-cols-3 gap-2 sm:grid-cols-4 ${className}`}>
      {attachments.map((attachment) => {
        const { file, url } = attachment
        return (
          <li key={url} className="pop relative">
            {file.type.startsWith('video/') ? (
              <video src={url} muted className="aspect-square w-full rounded-lg object-cover" />
            ) : (
              <img src={url} alt={file.name} className="aspect-square w-full rounded-lg object-cover" />
            )}
            <button
              type="button"
              aria-label={t('create.remove', { name: file.name })}
              onClick={() => onRemove(attachment)}
              className="press absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-md bg-page/85 hover:bg-page"
            >
              <Icon name="close" className="size-5" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
