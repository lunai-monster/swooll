import { createFileRoute } from '@tanstack/react-router'
import { homeQuery } from '~/features/feed/queries'
import { privateHead, requireAccount } from '~/features/session/guards'
import { useSession } from '~/features/session/useSession'
import { PostComposer } from './-new/PostComposer'
import { Train } from './-new/Train'

export const Route = createFileRoute('/new')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient } }) => queryClient.infiniteQuery({ ...homeQuery(false), staleTime: 'static' }),
  head: privateHead('nav.new'),
  component: Create,
})

function Create() {
  const { t } = useSession()
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <h1 className="sr-only">{t('nav.new')}</h1>
      <Train />
      <section className="flex flex-col justify-end gap-5 px-4 pt-14 pb-8 md:px-8 lg:pt-28">
        <h2 className="display text-section">{t('create.post')}</h2>
        <PostComposer />
      </section>
    </div>
  )
}
