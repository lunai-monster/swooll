import { Avatar } from '~/components/Avatar'
import type { Quoted } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'

export function find(id: string) {
  const target = document.querySelector(`[data-remark="${CSS.escape(id)}"]`)
  if (!target) return
  target.scrollIntoView({ block: 'center', behavior: 'smooth' })
  target.classList.remove('found')
  requestAnimationFrame(() => target.classList.add('found'))
}

export function Quote({ quoted }: { quoted: Quoted | null }) {
  const { t } = useSession()
  return (
    <div className="relative col-start-2 mb-0.5 flex min-w-0 items-center text-sm text-mute before:absolute before:top-1/2 before:-left-8 before:h-3 before:w-6.5 before:rounded-tl-lg before:border-t-2 before:border-l-2 before:border-line">
      {quoted ? (
        <button type="button" onClick={() => find(quoted.id)} className="flex min-w-0 items-center gap-1.5 hover:text-ink">
          <Avatar person={quoted.user} className="size-4.5 text-[0.625rem]" />
          <b className="shrink-0 font-semibold">{quoted.user.name}</b>
          <span className="truncate">{plain(quoted.body ?? '') || t('chat.media')}</span>
        </button>
      ) : (
        <span>{t('floor.hidden')}</span>
      )}
    </div>
  )
}
