import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { FormError } from '~/components/form/FormError'
import { INPUT } from '~/components/form/input'
import { homesKey } from '~/features/feed/keys'
import { useSession } from '~/features/session/useSession'
import { ago } from '~/lib/format'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'
import { postKey } from './keys'
import { addComment } from './posts.functions'
import type { Comment } from './types'

export function CommentForm({ id }: { id: string }) {
  const { t, account } = useSession()
  const refresh = useRefresh()
  const [body, setBody] = useState('')
  const comment = useAction(
    (text: string) => addComment({ data: { id, body: text } }),
    async () => {
      setBody('')
      await refresh(postKey(id), homesKey)
    },
  )
  if (!account)
    return (
      <Link to="/login" className="btn btn-soft self-start">
        {t('post.loginComment')}
      </Link>
    )
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (body.trim()) comment.run(body.trim())
      }}
    >
      <input
        aria-label={t('post.commentLabel')}
        placeholder={t('post.commentLabel')}
        autoComplete="off"
        maxLength={1000}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        className={`${INPUT} h-12 min-w-0 flex-1`}
      />
      <button type="submit" aria-busy={comment.pending} disabled={comment.pending || !body.trim()} className="btn btn-main min-h-12">
        {t('post.send')}
      </button>
      <FormError error={comment.error} />
    </form>
  )
}

export function CommentList({ comments }: { comments: Comment[] }) {
  const { t, locale } = useSession()
  if (comments.length === 0) return <p className="text-mute">{t('post.noComments')}</p>
  return (
    <ul className="grid gap-6">
      {comments.map((comment) => (
        <li key={comment.id} className="land flex gap-3">
          <Avatar person={comment.user} className="size-9 text-sm" />
          <div className="min-w-0">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <Link
                to="/@{$username}"
                params={{ username: comment.user.username }}
                className="font-semibold hover:underline"
              >
                {comment.user.name}
              </Link>
              <time dateTime={comment.created_at} className="text-sm text-mute" suppressHydrationWarning>
                {ago(comment.created_at, locale)}
              </time>
            </p>
            <p className="mt-1 max-w-[60ch] whitespace-pre-line break-words">{comment.body}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
