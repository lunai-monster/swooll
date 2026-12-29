import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { Field } from '~/components/form/Field'
import { fieldError, FormError } from '~/components/form/FormError'
import { AuthLayout } from '~/features/session/AuthLayout'
import { signUp, type SignUp } from '~/features/session/functions'
import { legalQuery } from '~/features/session/queries'
import { useAuth } from '~/features/session/useAuth'
import { useSession } from '~/features/session/useSession'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'

export const Route = createFileRoute('/signup')({
  beforeLoad: ({ context: { session } }) => {
    if (session.account) throw redirect({ to: '/@{$username}', params: { username: session.account.username } })
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(legalQuery),
  head: ({ match: { context } }) => {
    const { t } = translator(context.session.locale)
    return seo(context.session, { title: `${t('nav.join')} · Swooll`, description: t('meta.description'), path: '/signup' })
  },
  component: Join,
})

function Join() {
  const { t } = useSession()
  const { data: legal } = useSuspenseQuery(legalQuery)
  const [username, setUsername] = useState('')
  const { submit, pending, error } = useAuth((data: SignUp) => signUp({ data }))
  const documents = [
    { url: legal.terms_url, label: t('auth.terms') },
    { url: legal.privacy_url, label: t('auth.policy') },
  ].filter(({ url }) => url)
  const consent = fieldError(error, 'accept_terms')

  return (
    <AuthLayout title={t('auth.joinTitle')}>
      <form
        method="post"
        className="grid gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const read = (name: string) => String(form.get(name) ?? '')
          submit({
            name: read('name'),
            username: read('username'),
            email: read('email'),
            password: read('password'),
            birth_date: read('birth_date'),
            accept_terms: form.has('accept_terms'),
          })
        }}
      >
        <Field name="name" label={t('auth.name')} autoComplete="name" error={fieldError(error, 'name')} required />
        <Field
          name="username"
          label={t('auth.username')}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={username}
          onChange={(event) => setUsername(event.target.value.toLowerCase())}
          hint={username ? t('auth.usernameHint', { username }) : undefined}
          error={fieldError(error, 'username')}
          required
        />
        <Field name="email" type="email" label={t('auth.email')} autoComplete="email" error={fieldError(error, 'email')} required />
        <Field
          name="password"
          type="password"
          label={t('auth.password')}
          autoComplete="new-password"
          minLength={8}
          hint={t('auth.passwordHint')}
          error={fieldError(error, 'password')}
          required
        />
        <Field
          name="birth_date"
          type="date"
          label={t('auth.birth')}
          autoComplete="bday"
          hint={t('auth.birthHint', { age: legal.min_age })}
          error={fieldError(error, 'birth_date')}
          required
        />
        <div className="grid gap-2">
          <label className="flex items-start gap-3">
            <input name="accept_terms" type="checkbox" className="mt-0.5 size-6 shrink-0 accent-glow" required />
            {t('auth.accept')}
          </label>
          {documents.length > 0 && (
            <p className="flex gap-5 pl-9 text-sm">
              {documents.map(({ url, label }) => (
                <a key={label} href={url!} target="_blank" rel="noreferrer" className="py-1 underline underline-offset-4">
                  {label}
                </a>
              ))}
            </p>
          )}
          {consent && <p className="text-sm text-danger first-letter:uppercase">{consent}</p>}
        </div>
        <FormError error={error} />
        <button type="submit" className="btn btn-main" disabled={pending}>
          {t('auth.submitJoin')}
        </button>
      </form>
      <Link to="/login" className="mt-6 inline-block py-2 font-semibold underline underline-offset-4">
        {t('auth.toLogin')}
      </Link>
    </AuthLayout>
  )
}
