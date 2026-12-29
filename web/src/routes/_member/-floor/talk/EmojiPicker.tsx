import { type CSSProperties, type ToggleEvent, useId, useRef, useState } from 'react'
import { anchor } from '~/components/anchor'
import { Icon } from '~/components/Icon'
import { useDismiss } from '~/components/useDismiss'
import { EMOJIS } from '~/features/floor/reactions'
import { useSession } from '~/features/session/useSession'

const [WIDTH, HEIGHT] = [232, 224]

export function EmojiPicker({ onPick, className, small = false }: { onPick: (emoji: string) => void; className: string; small?: boolean }) {
  const { t } = useSession()
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [spot, setSpot] = useState<CSSProperties>({})
  useDismiss(panel, open)

  const prepare = (event: ToggleEvent) => {
    const opening = event.newState === 'open'
    if (opening && trigger.current) setSpot(anchor(trigger.current.getBoundingClientRect(), HEIGHT, WIDTH))
    setOpen(opening)
  }
  return (
    <>
      <button ref={trigger} type="button" popoverTarget={id} aria-expanded={open} aria-label={t('floor.react')} title={t('floor.react')} className={className}>
        <Icon name="smile" className={small ? 'size-4.5' : 'size-5'} />
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={t('floor.react')}
        onBeforeToggle={prepare}
        style={spot}
        className="unfold fixed inset-auto rounded-2xl border border-line bg-soft p-2 text-ink shadow-2xl"
      >
        {open && (
          <div className="grid grid-cols-4 gap-1">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={t('floor.cheer', { emoji })}
                onClick={() => {
                  panel.current?.hidePopover()
                  onPick(emoji)
                }}
                className="press grid h-12 place-items-center rounded-xl text-2xl hover:bg-line"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
