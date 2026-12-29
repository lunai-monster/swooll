import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { More } from '~/components/LoadMore'
import { homeQuery } from '~/features/feed/queries'
import { useSession } from '~/features/session/useSession'
import { LiveSlide } from './LiveSlide'
import { PostSlide } from './PostSlide'
import { Slide } from './Slide'
import { useOneByOne } from './useOneByOne'

export function StageFeed() {
  const { t } = useSession()
  const home = useSuspenseInfiniteQuery(homeQuery(false))
  const { data } = home
  const { posts, live, suggested } = data
  const list = useOneByOne<HTMLUListElement>()
  const shown = Math.ceil(posts.length / 2)
  return (
    <>
      <h1 className="sr-only">{t('nav.start')}</h1>
      <ul ref={list} data-feed="stage" className="feed">
        {posts.length === 0 || suggested ? (
          <Slide className="justify-end gap-8">
            <p className="max-w-[16em] display text-section">
              {suggested && posts.length > 0 ? t('home.suggested') : t('home.empty')}
            </p>
            <Link to="/explore" className="btn btn-white min-h-13 self-start px-7 text-lg">
              {t('nav.explore')}
            </Link>
          </Slide>
        ) : null}
        {posts.flatMap((post, index) => {
          const training = index % 2 === 0 ? live[index / 2] : undefined
          return [
            training && <LiveSlide key={training.id} workout={training} />,
            <PostSlide key={post.id} post={post} />,
          ]
        })}
        {live.slice(shown).map((workout) => (
          <LiveSlide key={workout.id} workout={workout} />
        ))}
      </ul>
      <More query={home} />
    </>
  )
}
