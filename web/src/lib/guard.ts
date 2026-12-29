import { redirect } from '@tanstack/react-router'
import type { Session } from '~/server/functions'
import { translator } from './locale'
import { seo } from './seo'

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
