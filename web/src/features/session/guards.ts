import { redirect } from '@tanstack/react-router'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'
import type { Session } from './session.functions'

export function requireAccount({ context: { session } }: { context: { session: Session } }) {
  if (!session.account) throw redirect({ to: '/login' })
}

export function requireGuest({ context: { session } }: { context: { session: Session } }) {
  if (session.account) throw redirect({ to: '/@{$username}', params: { username: session.account.username } })
}

type Head = { match: { context: { session: Session } } }

const headOf =
  (label: string, page: { path: string } | { hidden: true }) =>
  ({ match }: Head) => {
    const { session } = match.context
    const { t } = translator(session.locale)
    return seo(session, { title: `${t(label)} · Swooll`, description: t('meta.description'), ...page })
  }

export const publicHead = (label: string, path: string) => headOf(label, { path })
export const privateHead = (label: string) => headOf(label, { hidden: true })
