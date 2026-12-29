import { type CSSProperties, type ToggleEvent, useId, useRef, useState } from 'react'
import { anchor } from '~/components/anchor'
import { Icon } from '~/components/Icon'
import { useDismiss } from '~/components/useDismiss'
import { ACCEPT } from '~/features/media/upload'
import { useSession } from '~/features/session/useSession'

const [WIDTH, HEIGHT] = [232, 164]
const ITEM = 'press flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 font-medium hover:bg-line has-focus-visible:outline-2 has-focus-visible:outline-glow'

type Props = { className: string; onFiles: (files: File[]) => void; onPoll: () => void; onWorkout: () => void }

export function Extras({ className, onFiles, onPoll, onWorkout }: Props) {
  const { t } = useSession()
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [spot, setSpot] = useState<CSSProperties>({})
  useDismiss(panel, open)
  const close = () => panel.current?.hidePopover()
  const prepare = (event: ToggleEvent) => {
    const opening = event.newState === 'open'
    if (opening && trigger.current) setSpot(anchor(trigger.current.getBoundingClientRect(), HEIGHT, WIDTH))
    setOpen(opening)
  }
  return (
    <>
      <button ref={trigger} type="button" popoverTarget={id} aria-expanded={open} aria-label={t('floor.add')} title={t('floor.add')} className={className}>
        <Icon name="join" className={`size-6 transition-transform duration-300 ${open ? 'rotate-45' : ''}`} />
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="group"
        aria-label={t('floor.add')}
        onBeforeToggle={prepare}
        style={spot}
        className="unfold fixed inset-auto rounded-2xl border border-line bg-soft p-1.5 text-ink shadow-2xl"
      >
        <label className={ITEM}>
          <Icon name="photo" className="size-5.5 text-glow" />
          {t('floor.media')}
          <input
            type="file"
            multiple
            accept={ACCEPT}
            aria-label={t('create.media')}
            className="sr-only"
            onChange={(event) => {
              onFiles([...(event.target.files ?? [])])
              event.target.value = ''
              close()
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            close()
            onPoll()
          }}
          className={ITEM}
        >
          <Icon name="poll" className="size-5.5 text-glow" />
          {t('floor.poll')}
        </button>
        <button
          type="button"
          onClick={() => {
            close()
            onWorkout()
          }}
          className={ITEM}
        >
          <Icon name="timer" className="size-5.5 text-glow" />
          {t('floor.workout')}
        </button>
      </div>
    </>
  )
}
