import { Link } from '@tanstack/react-router'
import type { ReactNode, Ref } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import { InlineEditor } from '~/features/posts/manage/InlineEditor'
import { PostMenu } from '~/features/posts/manage/PostMenu'
import { useEditing } from '~/features/posts/manage/useEditing'
import { tone } from '~/features/posts/tones'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { scaled } from '~/features/text/scale'
import { ago } from '~/lib/format'
import { EntryWorkout } from './EntryWorkout'

export type Density = 'cosy' | 'roomy'

const DENSITY = {
  cosy: {
    header: 'gap-3 md:px-7 md:py-5',
    avatar: 'size-11 text-base',
    content: 'md:px-7 md:pb-6',
    words: 'md:gap-8 md:pt-5',
    caption: '',
  },
  roomy: {
    header: 'gap-4 md:p-8',
    avatar: 'size-11 text-base md:size-14 md:text-xl',
    content: 'md:gap-8 md:px-8 md:pb-8',
    words: 'md:gap-14 md:pt-6',
    caption: 'md:pt-8',
  },
}

export const isWordsOnly = (post: Post) => !post.workout && !post.media.some((item) => item.url)

type Props = {
  ref?: Ref<HTMLElement>
  post: Post
  density?: Density
  hero?: boolean
  photos: ReactNode
  text: ReactNode
  actions: ReactNode
  children?: ReactNode
}

export function EntryCard({ ref, post, density = 'cosy', hero, photos, text, actions, children }: Props) {
  const { t, locale } = useSession()
  const seal = post.visibility === 'private' ? 'lock' : post.visibility === 'followers' ? 'people' : null
  const { editing, start, stop } = useEditing(post.id, post.body)
  const style = DENSITY[density]
  const wordsOnly = isWordsOnly(post)
  const color = wordsOnly && (post.body ?? '').length <= 220 ? tone(post.id) : 'tone-night'
  return (
    <article ref={ref} data-entry={post.id} data-morph={`post-${post.id}`} data-hero={hero} className={`@container relative rounded-3xl ${editing ? 'z-10' : 'overflow-hidden'} ${color}`}>
      <header className={`flex items-center px-5 py-4 ${style.header}`}>
        <Avatar person={post.user} className={style.avatar} />
        <div className="min-w-0 flex-1 leading-tight">
          <Link to="/@{$username}" params={{ username: post.user.username }} className="block truncate font-semibold hover:underline">
            {post.user.name}
          </Link>
          <span className="block truncate text-sm opacity-70">@{post.user.username}</span>
        </div>
        <Link to="/p/$id" params={{ id: post.id }} className="shrink-0 text-sm opacity-70 hover:underline">
          <span className="flex items-center gap-1.5">
            {seal && <Icon name={seal} className="size-4" />}
            {seal && <span className="sr-only">{t(`privacy.${post.visibility}`)}</span>}
            <time dateTime={post.created_at} suppressHydrationWarning>
              {ago(post.created_at, locale)}
            </time>
          </span>
          {post.edited_at && <span className="block text-right text-xs">{t('post.edited')}</span>}
        </Link>
        <PostMenu post={post} onEdit={start} className="-mr-2.5 hover:bg-current/10 aria-expanded:bg-current/10" />
      </header>
      {photos}
      {post.workout ? <EntryWorkout workout={post.workout} /> : null}
      <div className={`grid gap-5 px-5 pb-5 ${style.content} ${wordsOnly ? `pt-3 ${style.words}` : `pt-5 ${style.caption}`}`}>
        {editing ? (
          <InlineEditor post={post} look={(body) => scaled(body, wordsOnly ? 'headline' : 'caption')} onDone={stop} />
        ) : (
          <>
            {text}
            <div className="flex items-center gap-2">{actions}</div>
          </>
        )}
      </div>
      {children}
    </article>
  )
}
