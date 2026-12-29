import { expect, type Page, test } from '@playwright/test'

const API = process.env.API_URL ?? 'http://localhost:4000'
const password = 'test-password'
const id = Date.now().toString(36)
const lifter = { username: `bia${id}`, token: '' }
const fan = { username: `ana${id}`, token: '' }

async function api(method: string, path: string, token?: string, body?: unknown) {
  const response = await fetch(`${API}/api/v1${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-forwarded-proto': 'https',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`${method} ${path} ${response.status} ${text}`)
  return text ? JSON.parse(text).data : null
}

const shot = (page: Page, name: string, fullPage = false) =>
  process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage }) : undefined

test.beforeAll(async () => {
  const person = { password, birth_date: '1995-03-15', accept_terms: true }
  const { token } = await api('POST', '/auth/register', undefined, {
    ...person,
    username: lifter.username,
    name: 'Bia Souza',
    email: `${lifter.username}@example.com`,
  })
  lifter.token = token
  await api('PATCH', '/me', token, { bio: 'Agachamento, café e paciência.' })
})

test.afterAll(async () => {
  for (const user of [lifter, fan]) {
    const session = await api('POST', '/auth/login', undefined, { login: user.username, password }).catch(() => null)
    if (session) await api('DELETE', '/me', session.token, { password })
  }
})

test('a guest returns to the requested page after signing in', async ({ page }) => {
  await page.goto('/gyms')
  await expect(page).toHaveURL(/\/login\?redirect=/)
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail ou nome de usuário').fill(lifter.username)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/gyms$/)
})

test('a visitor reads public pages, signs up and cheers live', async ({ page, context }) => {
  const problems: string[] = []
  page.on('pageerror', ({ message }) => {
    if (message !== 'Transition was skipped. New ViewTransition started') problems.push(message)
  })
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('404')) problems.push(message.text())
  })

  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Treine junto, ao vivo.')
  await shot(page, 'home')
  await shot(page, 'home-full', true)

  const [exercise] = await api('GET', '/exercises?q=agachamento', lifter.token)
  const workout = await api('POST', '/workouts', lifter.token, { title: 'Perna pesada', visibility: 'public' })
  const lift = (weight_kg: number, reps: number) =>
    api('POST', `/workouts/${workout.id}/sets`, lifter.token, { exercise_id: exercise.id, weight_kg, reps })
  await lift(60, 10)
  await lift(100, 8)
  const post = await api('POST', '/posts', lifter.token, { body: 'Hoje a barra subiu fácil.' })
  await api('POST', `/posts/${post.id}/comments`, lifter.token, { body: 'Amanhã tem mais.' })

  const html = await (await page.request.get(`/p/${post.id}`)).text()
  expect(html).toContain('<meta property="og:description" content="Hoje a barra subiu fácil."')
  await page.goto(`/p/${post.id}`)
  await expect(page.getByText('Amanhã tem mais.')).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shot(page, 'post')

  await page.goto(`/w/${workout.id}`)
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('link', { name: 'Entre para torcer' })).toBeVisible()
  await lift(120, 5)
  await expect(page.getByText('120 kg× 5')).toBeVisible({ timeout: 8000 })

  await page.getByRole('link', { name: 'Entre para torcer' }).click()
  await page.getByRole('link', { name: 'Primeira vez aqui? Crie uma conta' }).click()
  await page.waitForLoadState('networkidle')
  await page.getByLabel('Nome', { exact: true }).fill('Ana Lima')
  await page.getByLabel('Nome de usuário').fill(lifter.username)
  await page.getByLabel('E-mail').fill(`${fan.username}@example.com`)
  await page.getByLabel('Senha').fill(password)
  await page.getByLabel('Data de nascimento').fill('2015-01-01')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Criar conta' }).click()
  await expect(page.locator('[aria-invalid=true]')).not.toHaveCount(0)
  await shot(page, 'signup')
  await page.getByLabel('Data de nascimento').fill('1995-03-15')
  await page.getByLabel('Nome de usuário').fill(fan.username)
  await page.getByRole('button', { name: 'Criar conta' }).click()
  await expect(page).toHaveURL(new RegExp(`/@${fan.username}$`))

  const session = (await context.cookies()).find(({ name }) => name.endsWith('swooll_session'))
  expect(session?.httpOnly).toBe(true)
  expect(await page.content()).not.toContain(session!.value)

  await page.goto(`/@${lifter.username}`)
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Seguir' }).click()
  await expect(page.getByRole('button', { name: 'Seguindo' })).toBeEnabled()
  await expect(page.getByText('1 seguidor', { exact: true })).toBeVisible()
  await shot(page, 'profile')
  await page.getByRole('link', { name: 'Hoje a barra subiu fácil.' }).click()
  await expect(page).toHaveURL(new RegExp(`/p/${post.id}$`))
  await page.getByRole('button', { name: 'Respeito 0' }).click()
  await expect(page.getByRole('button', { name: 'Respeito 1' })).toBeEnabled()

  await page.waitForLoadState('networkidle')
  await page.getByLabel('Escreva um comentário').fill('Que série bonita!')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText('Que série bonita!')).toBeVisible()
  await expect
    .poll(async () => (await api('GET', '/notifications', lifter.token)).map((item: { kind: string }) => item.kind))
    .toEqual(['comment', 'respect', 'follow'])

  await page.getByRole('link', { name: 'Início', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Treinando agora' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Bia Souza 120 kg × 5' })).toBeVisible()
  await expect(page.getByText('Hoje a barra subiu fácil.')).toBeVisible()
  await shot(page, 'feed')
  await page.getByRole('button', { name: 'Estilo do feed' }).click()
  await page.getByRole('button', { name: 'Um por vez' }).click()
  await expect(page.locator('.feed')).toBeVisible()
  await page.reload()
  const screen = () =>
    page.evaluate(() => scrollY / document.querySelector<HTMLElement>('.feed > li')!.offsetHeight)
  await page.waitForLoadState('networkidle')
  await page.mouse.move(700, 400)
  await page.mouse.wheel(0, 100)
  await expect.poll(screen).toBe(1)
  await page.getByRole('button', { name: 'Estilo do feed' }).click()
  await page.getByRole('button', { name: 'Vertical' }).click()
  await expect(page.locator('[data-feed=line]')).toBeVisible()
  await page.reload()
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Estilo do feed' }).click()
  await expect(page.getByRole('button', { name: 'Vertical' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Mural' }).click()
  await expect(page.locator('[data-feed=list]')).toBeVisible()
  await page.getByLabel('O que rolou no treino?').fill('Cheguei agora.')
  await page.getByRole('button', { name: 'Publicar post' }).click()
  const mine = page.getByRole('article').filter({ hasText: 'Cheguei agora.' })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.setViewportSize({ width: 1440, height: 900 })
  await mine.getByRole('button', { name: 'Comentários 0' }).click()
  await mine.getByLabel('Escreva um comentário').fill('Bora!')
  await mine.getByRole('button', { name: 'Enviar' }).click()
  await expect(mine.getByText('Bora!')).toBeVisible()
  await expect(mine.getByRole('button', { name: 'Comentários 1' })).toBeVisible()
  await page.getByRole('link', { name: 'Explorar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Explorar' })).toBeAttached()
  await expect(page.getByText('Hoje a barra subiu fácil.').first()).toBeVisible()
  await shot(page, 'explore')

  await page.goto(`/w/${workout.id}`)
  await expect(page.getByText('1 assistindo')).toBeVisible()
  const started = Date.now()
  await lift(142.5, 3)
  await expect(page.getByText('142,5 kg× 3')).toBeVisible({ timeout: 3000 })
  expect(Date.now() - started).toBeLessThan(3000)
  await page.getByRole('button', { name: 'Torcer com 🔥' }).click()
  await page.getByRole('button', { name: 'Torcer com 💪' }).click()
  await expect(page.locator('.cheer')).toHaveCount(2)
  await shot(page, 'live')
  await api('POST', `/workouts/${workout.id}/finish`, lifter.token)
  await expect(page.getByText('Ao vivo')).toHaveCount(0)

  await page.getByRole('link', { name: 'Criar', exact: true }).click()
  await page.getByLabel('Nome do treino').fill('Primeiro treino')
  await page.getByRole('button', { name: 'Começar treino' }).click()
  await expect(page).toHaveURL(/\/w\//)
  await page.getByRole('combobox', { name: 'Exercício' }).click()
  await page.getByRole('option', { name: /^Agachamento/ }).first().click()
  await page.getByRole('button', { name: 'Aumentar Carga (kg)' }).click()
  await page.getByRole('button', { name: 'Registrar série' }).click()
  await expect(page.getByText('22,5 kg× 8')).toBeVisible()
  await shot(page, 'logger')
  await page.getByRole('button', { name: 'Finalizar treino' }).click()
  await page.getByRole('button', { name: 'Publicar treino' }).click()
  await expect(page).toHaveURL(/\/p\//)

  await page.goto('/settings')
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('heading', { name: 'Confirme seu e-mail' })).toBeVisible()
  await page.getByLabel('Bio').fill('Começando hoje.')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Salvo')).toBeVisible()
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page.getByRole('link', { name: 'Entrar' }).first()).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.getByRole('combobox', { name: 'Idioma' }).click()
  await page.getByRole('option', { name: 'Español' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Entrena en compañía, en vivo.')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  const missing = await page.goto('/@ninguem-mesmo')
  expect(missing?.status()).toBe(404)
  await shot(page, 'missing')

  await page.setViewportSize({ width: 390, height: 844 })
  for (const [name, path] of Object.entries({ home: '/', workout: `/w/${workout.id}`, profile: `/@${lifter.username}`, signup: '/signup' })) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await shot(page, `mobile-${name}`)
  }
  expect(problems).toEqual([])
})
