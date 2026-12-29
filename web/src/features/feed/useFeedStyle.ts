import { useQueryClient } from '@tanstack/react-query'
import { sessionQuery } from '~/features/session/queries'
import { type FeedStyle, setFeed } from '~/features/session/session.functions'

export function useFeedStyle() {
  const client = useQueryClient()
  return async (feed: FeedStyle) => {
    void setFeed({ data: feed })
    const apply = () => {
      client.setQueryData(sessionQuery.queryKey, (session) => session && { ...session, feed })
      window.scrollTo(0, 0)
    }
    const effect = await import('./warp').catch(() => null)
    if (effect) void effect.warp(feed, apply)
    else apply()
  }
}
