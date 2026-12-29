import { createFileRoute } from '@tanstack/react-router'
import { Dither } from '~/components/Dither'
import { useSession } from '~/lib/session'

export const Route = createFileRoute('/messages/')({ component: Pick })

function Pick() {
  const { t } = useSession()
  return (
    <section className="relative isolate flex items-end p-8 max-md:hidden">
      <Dither kind="ridge" seed="chat" level={0.7} clear="bottom top" moving className="absolute inset-0 -z-10" />
      <p className="display max-w-[10ch] text-6xl">{t('chat.pick')}</p>
    </section>
  )
}
