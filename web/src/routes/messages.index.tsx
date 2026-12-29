import { createFileRoute } from '@tanstack/react-router'
import { useSession } from '~/lib/session'

export const Route = createFileRoute('/messages/')({ component: Pick })

function Pick() {
  const { t } = useSession()
  return (
    <section className="flex items-end p-8 max-md:hidden">
      <p className="display max-w-[14ch] text-section">{t('chat.pick')}</p>
    </section>
  )
}
