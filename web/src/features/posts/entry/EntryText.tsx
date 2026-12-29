import { useMemo, useState } from 'react'
import { useSession } from '~/features/session/useSession'
import { plain, readBlocks } from '~/features/text/parse'
import { RichText } from '~/features/text/RichText'
import { type Scale, scaled } from '~/features/text/scale'

const LONG = 420

export function EntryText({ text, size, expanded = false }: { text: string; size: Scale; expanded?: boolean }) {
  const { t } = useSession()
  const [whole, setWhole] = useState(expanded)
  const { blocks, length } = useMemo(() => ({ blocks: readBlocks(text), length: plain(text).length }), [text])
  if (!text) return null
  const cut = length > LONG && !whole
  return (
    <div>
      <div className={cut ? 'max-h-[11rem] overflow-hidden' : undefined}>
        <RichText blocks={blocks} className={`text-pretty has-[strong]:font-normal ${scaled(text, size)}`} />
      </div>
      {cut ? (
        <button type="button" onClick={() => setWhole(true)} className="mt-1 min-h-11 font-semibold underline underline-offset-4">
          {t('post.expand')}
        </button>
      ) : null}
    </div>
  )
}
