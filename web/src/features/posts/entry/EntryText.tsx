import { useState } from 'react'
import { useSession } from '~/features/session/useSession'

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

const SIZES = { headline, caption }

export function EntryText({ text, size, expanded = false }: { text: string; size: keyof typeof SIZES; expanded?: boolean }) {
  const { t } = useSession()
  const [whole, setWhole] = useState(expanded)
  const cut = text.length > LONG && !whole
  if (!text) return null
  return (
    <div>
      <p className={`text-pretty whitespace-pre-line [overflow-wrap:anywhere] ${SIZES[size](text.length)} ${cut ? 'line-clamp-6' : ''}`}>
        {text}
      </p>
      {cut ? (
        <button type="button" onClick={() => setWhole(true)} className="mt-1 min-h-11 font-semibold underline underline-offset-4">
          {t('post.expand')}
        </button>
      ) : null}
    </div>
  )
}
