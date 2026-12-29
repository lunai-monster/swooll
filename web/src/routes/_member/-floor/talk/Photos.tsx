import { useRef, useState } from 'react'
import { Icon } from '~/components/Icon'
import type { Media } from '~/features/media/types'
import { Video } from '~/features/media/Video'
import { useSession } from '~/features/session/useSession'

const TALLEST = 20

export function Photos({ media }: { media: Media[] }) {
  const { t } = useSession()
  const viewer = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState<Media | null>(null)
  const ready = media.filter(({ url }) => url)
  const alone = ready.length === 1
  return (
    <div className={`mt-1.5 mb-1 ${alone ? '' : 'grid max-w-lg grid-cols-2 gap-1.5'}`}>
      {ready.map((item) => {
        const ratio = (item.width ?? 4) / (item.height ?? 3)
        const size = alone ? { aspectRatio: ratio, width: `min(100%, 28rem, ${ratio * TALLEST}rem)` } : { aspectRatio: 1, width: '100%' }
        if (item.kind === 'video') return <Video key={item.id} media={item} label={t('chat.media')} style={size} className="rounded-2xl object-contain" />
        return (
          <button
            key={item.id}
            type="button"
            aria-label={t('floor.enlarge')}
            onClick={() => {
              setShown(item)
              viewer.current?.showModal()
            }}
            style={size}
            className="press block overflow-hidden rounded-2xl bg-soft"
          >
            <img src={item.url!} alt={item.alt ?? ''} loading="lazy" className="size-full object-cover" />
          </button>
        )
      })}
      <dialog
        ref={viewer}
        aria-label={t('chat.media')}
        onClick={() => viewer.current?.close()}
        onClose={() => setShown(null)}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-page/92"
      >
        {shown && <img src={shown.url!} alt={shown.alt ?? t('chat.media')} className="land max-h-[90dvh] max-w-[94vw] rounded-2xl object-contain" />}
        <button type="button" aria-label={t('floor.shrink')} className="press fixed top-4 right-4 grid size-12 place-items-center rounded-full bg-soft text-ink hover:bg-line">
          <Icon name="close" />
        </button>
      </dialog>
    </div>
  )
}
