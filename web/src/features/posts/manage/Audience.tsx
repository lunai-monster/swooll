import { useQueryClient } from '@tanstack/react-query'
import { FormError } from '~/components/form/FormError'
import { Icon } from '~/components/Icon'
import { editPost } from '~/features/posts/cache'
import { updatePost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { VISIBILITIES, type Visibility } from '~/lib/visibility'

const ICONS = { public: 'globe', followers: 'people', private: 'lock' } as const

export function Audience({ post }: { post: Post }) {
  const { t } = useSession()
  const client = useQueryClient()
  const change = useAction(
    (visibility: Visibility) => updatePost({ data: { id: post.id, visibility } }),
    (saved) => editPost(client, saved),
  )
  const shown = change.sending ?? post.visibility
  const picked = VISIBILITIES.findIndex((key) => key === shown)
  return (
    <div className="grid gap-2 p-1.5">
      <p className="px-1.5 text-sm font-medium text-mute">{t('create.who')}</p>
      <div role="group" aria-label={t('create.who')} className="relative isolate grid grid-cols-3 rounded-xl bg-page/50 p-1">
        <i
          aria-hidden="true"
          className="absolute inset-y-1 left-1 -z-10 w-[calc((100%-0.5rem)/3)] rounded-lg bg-volt transition-[translate] duration-450 ease-snap"
          style={{ translate: `${picked * 100}%` }}
        />
        {VISIBILITIES.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === shown}
            disabled={change.pending}
            onClick={() => key !== shown && change.run(key)}
            className="press grid min-w-0 justify-items-center gap-1 rounded-lg px-1 py-2.5 text-sm font-semibold text-mute hover:text-ink aria-pressed:text-white"
          >
            <Icon name={ICONS[key]} className="size-5" />
            <span className="max-w-full truncate">{t(`privacy.${key}`)}</span>
          </button>
        ))}
      </div>
      <FormError error={change.error} />
    </div>
  )
}
