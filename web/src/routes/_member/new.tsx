import { createFileRoute } from '@tanstack/react-router'
import { homeQuery } from '~/features/feed/queries'
import { privateHead } from '~/features/session/head'
import { useSession } from '~/features/session/useSession'
import { PostComposer } from './-new/PostComposer'
import { Train } from './-new/Train'

export const Route = createFileRoute('/_member/new')({
  loader: ({ context: { queryClient } }) => queryClient.infiniteQuery({ ...homeQuery(false), staleTime: 'static' }),
  head: privateHead('nav.new'),
  component: Create,
})

function Create() {
  const { t } = useSession()
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-4 px-4 pt-20 pb-8 md:px-8 md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-6 lg:pt-28">
      <h1 className="sr-only">{t('nav.new')}</h1>
      <PostComposer />
      <Train />
    </div>
  )
}
