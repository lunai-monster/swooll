import { createFileRoute } from '@tanstack/react-router'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'

export const Route = createFileRoute('/_member/messages/')({ component: Pick })

function Pick() {
  const { t } = useSession()
  return (
    <section className="relative isolate flex items-end overflow-hidden p-8 max-md:hidden">
      <Dither frame="screen" kind="vortex" seed="messages" level={0.9} at={[0.55, 0.42]} clear="bottom" moving className="absolute inset-0 -z-10" />
      <p className="display max-w-[14ch] text-headline">{t('chat.pick')}</p>
    </section>
  )
}
