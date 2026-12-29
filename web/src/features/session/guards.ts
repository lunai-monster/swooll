import { redirect } from '@tanstack/react-router'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'
import type { Session } from './functions'

export function requireAccount({ context: { session } }: { context: { session: Session } }) {
  if (!session.account) throw redirect({ to: '/login' })
}

export const privateHead =
  (label: string) =>
  ({ match }: { match: { context: { session: Session } } }) => {
    const { session } = match.context
    const { t } = translator(session.locale)
    return seo(session, { title: `${t(label)} · Swooll`, description: t('meta.description'), hidden: true })
  }
