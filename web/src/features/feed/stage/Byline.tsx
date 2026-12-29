import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import { Ticker } from '~/components/Ticker'
import { ACTION } from '~/features/posts/action'
import { PostMenu } from '~/features/posts/manage/PostMenu'
import { RespectButton } from '~/features/posts/RespectButton'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { ago } from '~/lib/format'

export function Byline({ post, onEdit, open = false }: { post: Post; onEdit: () => void; open?: boolean }) {
  const { t, locale } = useSession()
  return (
    <header className="flex items-center gap-2">
      <Avatar person={post.user} className="size-10 text-base ring-1 ring-white/35" />
      <div className="ml-1 min-w-0 flex-1 leading-tight">
        <Link to="/@{$username}" params={{ username: post.user.username }} className="block truncate font-semibold hover:underline">
          {post.user.name}
        </Link>
        <Link to="/p/$id" params={{ id: post.id }} className="text-sm opacity-75 hover:underline">
          <time dateTime={post.created_at} suppressHydrationWarning>
            {ago(post.created_at, locale)}
          </time>
        </Link>
      </div>
      <RespectButton post={post} />
      {!open && (
        <Link to="/p/$id" params={{ id: post.id }} className={`${ACTION} bg-current/10 hover:bg-current/20`}>
          <Icon name="comment" />
          <span className="sr-only">{t('post.comments')} </span>
          <Ticker value={post.comments_count} />
        </Link>
      )}
      <PostMenu post={post} onEdit={onEdit} className="bg-current/10 hover:bg-current/20" />
    </header>
  )
}
