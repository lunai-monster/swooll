import type { Extra } from './useTalk'
import { Avatar } from '~/components/Avatar'
import { useSession } from '~/features/session/useSession'
import { readBlocks } from '~/features/text/parse'
import { RichText } from '~/features/text/RichText'
import type { Draft as Pending } from '~/lib/useOutbox'

export function Draft({ draft, onRetry }: { draft: Pending<Extra>; onRetry: () => void }) {
  const { t, account } = useSession()
  return (
    <li className="mt-2.5 grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3.5 px-3 py-1">
      {account && <Avatar person={account} className="size-10 text-base opacity-60" />}
      <div className="min-w-0">
        <p className="leading-snug font-semibold opacity-60">{account?.name}</p>
        {draft.body && <RichText blocks={readBlocks(draft.body)} className="max-w-[44rem] leading-[1.55] opacity-60" />}
        {draft.extra && draft.extra.files.length > 0 && (
          <div className="flex flex-wrap gap-1.5 py-1.5">
            {draft.extra.files.map(({ url, file }) =>
              file.type.startsWith('video/') ? (
                <video key={url} src={url} muted className="beat size-28 rounded-2xl object-cover" />
              ) : (
                <img key={url} src={url} alt="" className="beat size-28 rounded-2xl object-cover" />
              ),
            )}
          </div>
        )}
        {draft.extra?.choices.map((choice) => (
          <p key={choice} className="mt-1.5 max-w-md rounded-xl bg-soft px-3.5 py-2.5 opacity-60">
            {choice}
          </p>
        ))}
        {draft.extra?.workout && <p className="beat font-semibold text-glow">{draft.extra.workout.title ?? t('workout.untitled')}</p>}
        {draft.error && (
          <button type="button" onClick={onRetry} className="min-h-9 text-sm font-semibold text-danger underline underline-offset-4">
            {draft.error.message || t('live.retry')}
          </button>
        )}
      </div>
    </li>
  )
}
