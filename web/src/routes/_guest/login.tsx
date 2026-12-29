import { createFileRoute, Link } from '@tanstack/react-router'
import { Field } from '~/components/form/Field'
import { FormError } from '~/components/form/FormError'
import { publicHead } from '~/features/session/head'
import { signIn } from '~/features/session/session.functions'
import { useSession } from '~/features/session/useSession'
import { AuthLayout } from './-auth/AuthLayout'
import { useAuth } from './-auth/useAuth'

export const Route = createFileRoute('/_guest/login')({
  head: publicHead('nav.login', '/login'),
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
        <button type="submit" className="btn btn-main" aria-busy={pending} disabled={pending}>
          {t('auth.submitLogin')}
        </button>
      </form>
      <Link to="/signup" search={(kept) => kept} className="mt-6 inline-block py-2 font-semibold underline underline-offset-4">
        {t('auth.toJoin')}
      </Link>
    </AuthLayout>
  )
}
