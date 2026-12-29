import { useMemo, useState } from 'react'
import { useSession } from '~/features/session/useSession'
import { plain, readBlocks } from '~/features/text/parse'
import { RichText } from '~/features/text/RichText'

const LONG = 420

function headline(length: number) {
  if (length <= 90) return 'text-[2.250rem]/[1.08] font-semibold tracking-[-0.035em] @xl:text-[3.250rem]/[1.05]'
  if (length <= 220) return 'text-[1.625rem]/[1.2] font-semibold tracking-[-0.025em] @xl:text-[2.125rem]/[1.18]'
  return 'text-lg/[1.6]'
}

function caption(length: number) {
  if (length <= 160) return 'text-xl/snug font-medium tracking-[-0.015em] md:text-2xl/snug'
  return 'text-[1.063rem]/[1.6]'
}

const SIZES = { headline, caption, structured: () => 'text-lg/[1.5] @xl:text-xl/[1.5]' }

type Size = 'headline' | 'caption'

export function lookOf(text: string, size: Size) {
  const structured = readBlocks(text).some(({ kind }) => kind !== 'paragraph')
  return SIZES[structured ? 'structured' : size](plain(text).length)
}

export function EntryText({ text, size, expanded = false }: { text: string; size: Size; expanded?: boolean }) {
  const { t } = useSession()
  const [whole, setWhole] = useState(expanded)
  const { blocks, length } = useMemo(() => ({ blocks: readBlocks(text), length: plain(text).length }), [text])
  if (!text) return null
  const cut = length > LONG && !whole
  const structured = blocks.some(({ kind }) => kind !== 'paragraph')
  return (
    <div>
      <div className={cut ? 'max-h-[11rem] overflow-hidden' : undefined}>
        <RichText blocks={blocks} className={`text-pretty has-[strong]:font-normal ${SIZES[structured ? 'structured' : size](length)}`} />
      </div>
      {cut ? (
        <button type="button" onClick={() => setWhole(true)} className="mt-1 min-h-11 font-semibold underline underline-offset-4">
          {t('post.expand')}
        </button>
      ) : null}
    </div>
  )
}
