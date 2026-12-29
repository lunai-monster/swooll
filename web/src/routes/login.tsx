import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { Field } from '~/components/form/Field'
import { FormError } from '~/components/form/FormError'
import { AuthLayout } from '~/features/session/AuthLayout'
import { signIn } from '~/features/session/functions'
import { useAuth } from '~/features/session/useAuth'
import { useSession } from '~/features/session/useSession'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/login')({
  beforeLoad: ({ context: { session } }) => {
    if (session.account) throw redirect({ to: '/@{$username}', params: { username: session.account.username } })
  },
  head: ({ match: { context } }) => {
    const { t } = translator(context.session.locale)
    return seo(context.session, { title: `${t('nav.login')} · Swooll`, description: t('meta.description'), path: '/login' })
  },
  component: Login,
})

function Login() {
  const { t } = useSession()
  const { submit, pending, error } = useAuth((data: { login: string; password: string }) => signIn({ data }))
  return (
    <AuthLayout title={t('auth.loginTitle')}>
      <form
        method="post"
        className="grid gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          submit({ login: String(form.get('login')), password: String(form.get('password')) })
        }}
      >
        <Field name="login" label={t('auth.login')} autoComplete="username" autoCapitalize="none" required />
        <Field name="password" type="password" label={t('auth.password')} autoComplete="current-password" required />
        <FormError error={error} />
        <button type="submit" className="btn btn-main" disabled={pending}>
          {t('auth.submitLogin')}
        </button>
      </form>
      <Link to="/signup" className="mt-6 inline-block py-2 font-semibold underline underline-offset-4">
        {t('auth.toJoin')}
      </Link>
    </AuthLayout>
  )
}
