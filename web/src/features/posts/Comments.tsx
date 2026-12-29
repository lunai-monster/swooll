import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { type ReactNode, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import { Typing } from '~/components/Typing'
import type { Person } from '~/features/people/types'
import { useSession } from '~/features/session/useSession'
import { RichLine } from '~/features/text/RichText'
import { ago } from '~/lib/format'
import { useAction } from '~/lib/useAction'
import { type Draft, useOutbox } from '~/lib/useOutbox'
import { addComment, removeComment } from './cache'
import { deleteComment, postComment } from './posts.functions'
import type { Comment, Post } from './types'
import type { Talk } from './usePostChannel'

function CommentForm({ onSend, onType }: { onSend: (body: string) => void; onType: () => void }) {
  const { t, account } = useSession()
  const [body, setBody] = useState('')
  if (!account)
    return (
      <Link to="/login" className="btn btn-soft self-start">
        {t('post.loginComment')}
      </Link>
    )
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!body.trim()) return
        onSend(body.trim())
        setBody('')
      }}
    >
      <input
        aria-label={t('post.commentLabel')}
        placeholder={t('post.commentLabel')}
        autoComplete="off"
        maxLength={1000}
        value={body}
        onChange={(event) => {
          setBody(event.target.value)
          if (event.target.value) onType()
        }}
        className={`${INPUT} h-12 min-w-0 flex-1`}
      />
      <button type="submit" disabled={!body.trim()} className="btn btn-main min-h-12">
        {t('post.send')}
      </button>
    </form>
  )
}

function Row({ person, body, meta, action }: { person: Person; body: string; meta: ReactNode; action?: ReactNode }) {
  return (
    <li className="land flex gap-3">
      <Avatar person={person} className="size-9 text-sm" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <Link to="/@{$username}" params={{ username: person.username }} className="font-semibold hover:underline">
            {person.name}
          </Link>
          {meta}
        </p>
        <p className="mt-1 max-w-[60ch] whitespace-pre-line [overflow-wrap:anywhere]">
          <RichLine text={body} />
        </p>
      </div>
      {action}
    </li>
  )
}

function RemoveButton({ comment }: { comment: Comment }) {
  const { t } = useSession()
  const client = useQueryClient()
  const [sure, setSure] = useState(false)
  const remove = useAction(
    () => deleteComment({ data: comment.id }),
    () => removeComment(client, comment.post_id, comment.id),
  )
  return (
    <button
      type="button"
      aria-label={sure ? t('post.deleteSure') : t('post.deleteComment')}
      title={t('post.deleteComment')}
      aria-busy={remove.pending}
      disabled={remove.pending}
      onClick={() => (sure ? remove.run() : setSure(true))}
      onBlur={() => setSure(false)}
      className={`press grid h-9 min-w-9 shrink-0 place-items-center rounded-lg px-2 text-sm font-semibold ${sure ? 'bg-danger text-page' : 'text-mute hover:bg-current/10 hover:text-ink'}`}
    >
      {sure ? t('post.deleteSure') : <Icon name="close" className="size-4" />}
    </button>
  )
}

const arrived = (draft: Draft, comments: Comment[], me: string) =>
  comments.some(({ id, body, user }) => user.id === me && body === draft.body && id > draft.after)

export function Comments({ post, comments, talk }: { post: Post; comments: Comment[] | undefined; talk: Talk }) {
  const { t, account, locale } = useSession()
  const client = useQueryClient()
  const outbox = useOutbox(
    ({ body }) => postComment({ data: { id: post.id, body } }),
    (comment) => addComment(client, comment),
  )
  const drafts = account ? outbox.drafts.filter((draft) => !arrived(draft, comments ?? [], account.id)).reverse() : []
  return (
    <div className="grid gap-4">
      <CommentForm onSend={(body) => outbox.submit(body, comments?.[0]?.id)} onType={talk.announce} />
      {account ? <Typing names={talk.typing} className="-my-1" /> : null}
      {comments?.length === 0 && drafts.length === 0 ? <p className="text-mute">{t('post.noComments')}</p> : null}
      <ul className="grid gap-6">
        {drafts.map((draft) => (
          <Row
            key={draft.key}
            person={account!}
            body={draft.body}
            meta={
              draft.error ? (
                <button type="button" onClick={() => outbox.retry(draft)} className="text-sm font-semibold text-danger underline underline-offset-4">
                  {draft.error.message || t('live.retry')}
                </button>
              ) : (
                <span className="text-sm text-mute">{t('live.sending')}</span>
              )
            }
          />
        ))}
        {comments?.map((comment) => (
          <Row
            key={comment.id}
            person={comment.user}
            body={comment.body}
            meta={
              <time dateTime={comment.created_at} className="text-sm text-mute" suppressHydrationWarning>
                {ago(comment.created_at, locale)}
              </time>
            }
            action={account && [comment.user.id, post.user.id].includes(account.id) ? <RemoveButton comment={comment} /> : null}
          />
        ))}
      </ul>
    </div>
  )
}
