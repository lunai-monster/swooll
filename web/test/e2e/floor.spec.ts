import { type Browser, expect, type Page, test } from '@playwright/test'

const API = process.env.API_URL ?? 'http://localhost:4000'
const password = 'test-password'
const id = Date.now().toString(36)
const ana = { username: `ana_f${id}`, name: 'Ana Lima', token: '' }
const bia = { username: `bia_f${id}`, name: 'Bia Souza', token: '' }

const opened: string[] = []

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

async function mailedCode(address: string) {
  const { data } = await (await fetch(`${API}/dev/mailbox/json`)).json()
  const mail = data.find((item: { to: string[] }) => item.to.some((to) => to.includes(address)))
  return mail?.text_body.match(/\b\d{6}\b/)?.[0]
}

test.beforeAll(async () => {
  for (const person of [ana, bia]) {
    const email = `${person.username}@example.com`
    const { token } = await api('POST', '/auth/register', undefined, {
      username: person.username,
      name: person.name,
      email,
      password,
      birth_date: '1995-03-15',
      accept_terms: true,
    })
    person.token = token
    await expect.poll(() => mailedCode(email), { timeout: 5000 }).toBeTruthy()
    await api('PUT', '/me/email/confirmation', token, { code: await mailedCode(email) })
  }
})

test.afterAll(async () => {
  for (const circle of opened) await api('DELETE', `/circles/${circle}`, ana.token).catch(() => {})
  for (const { token } of [bia, ana]) if (token) await api('DELETE', '/me', token, { password })
})

async function enter(browser: Browser, person: typeof ana, problems: string[]) {
  const page = await (await browser.newContext({ locale: 'pt-BR', permissions: ['clipboard-read', 'clipboard-write'] })).newPage()
  page.on('pageerror', ({ message }) => {
    if (!message.startsWith('Transition was skipped')) problems.push(message)
  })
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  await page.goto('/login?redirect=/')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail ou nome de usuário').fill(person.username)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.locator('[data-feed=list]')).toBeVisible()
  await page.waitForLoadState('networkidle')
  return page
}

const shot = (page: Page, name: string) =>
  process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/floor-${name}.png` }) : undefined

test('two people meet, talk and branch a circle on the floor', async ({ browser }) => {
  const problems: string[] = []
  const [first, second] = await Promise.all([enter(browser, ana, problems), enter(browser, bia, problems)])
  await Promise.all([first.goto('/floor'), second.goto('/floor')])
  for (const page of [first, second]) await expect(page.getByRole('button', { name: 'Reagir com 🔥' })).toBeEnabled()
  const title = `Agachar todo dia ${id}`

  await first.getByRole('button', { name: 'Abrir roda' }).click()
  await first.getByRole('textbox').fill(title)
  await first.getByRole('button', { name: 'Abrir roda' }).click()
  await expect(first).toHaveURL(/c=/)
  opened.push(new URL(first.url()).searchParams.get('c') ?? '')

  await second.getByRole('listitem').filter({ hasText: title }).getByRole('button').click()
  await expect(first.getByText('2 pessoas aqui').first()).toBeVisible()

  const say = first.getByLabel('Fale com a roda')
  await say.fill('Fiz 100kg x 5 hoje e **não doeu**')
  await expect(second.getByText('Ana Lima está digitando')).toBeVisible()
  await shot(second, 'typing')
  await say.press('Enter')
  const heard = second.locator('[data-remark]').filter({ hasText: 'não doeu' })
  await expect(heard).toBeVisible()
  await expect(heard).not.toContainText('**')
  await shot(second, 'talk')

  await second.getByRole('button', { name: 'Reagir com 🔥' }).click()
  await expect(first.locator('.cheer')).toBeVisible()

  await second.getByRole('button', { name: 'Sair da roda' }).click()
  await say.fill('Alguém aí treina à noite?')
  await say.press('Enter')
  await expect(second.locator('.echo')).toContainText('treina à noite')
  await second.waitForTimeout(500)
  await shot(second, 'echo')

  const mine = first.locator('[data-remark]').filter({ hasText: 'treina à noite' })
  await mine.hover()
  await mine.getByRole('button', { name: 'Opções da fala' }).click()
  await mine.getByRole('button', { name: 'Abrir roda daqui' }).click()
  await first.getByRole('textbox').fill(`Treino noturno ${id}`)
  await first.getByRole('button', { name: 'Abrir roda' }).click()
  await expect(first.getByText('Nasceu de uma fala de Ana Lima')).toBeVisible()
  opened.push(new URL(first.url()).searchParams.get('c') ?? '')
  await expect(second.getByRole('listitem').filter({ hasText: `Treino noturno ${id}` })).toBeVisible()
  await first.waitForTimeout(1200)
  await shot(first, 'branch')
  await shot(second, 'list')

  await first.setViewportSize({ width: 390, height: 844 })
  await first.waitForTimeout(900)
  await shot(first, 'phone')
  await first.getByRole('button', { name: 'Fechar roda' }).click()
  await expect(second.getByRole('listitem').filter({ hasText: `Treino noturno ${id}` })).toHaveCount(0)
  await first.waitForTimeout(1200)
  await shot(first, 'phone-list')
  expect(problems).toEqual([])
})
