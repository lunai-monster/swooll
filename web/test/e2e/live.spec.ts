import { type Browser, expect, type Page, test } from '@playwright/test'

const API = process.env.API_URL ?? 'http://localhost:4000'
const password = 'test-password'
const id = Date.now().toString(36)
const ana = { username: `ana_l${id}`, name: 'Ana Lima', token: '' }
const bia = { username: `bia_l${id}`, name: 'Bia Souza', token: '' }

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
  await api('PUT', `/users/${bia.username}/follow`, ana.token)
  await api('PUT', `/users/${ana.username}/follow`, bia.token)
})

test.afterAll(async () => {
  for (const { token } of [ana, bia]) if (token) await api('DELETE', '/me', token, { password })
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
  process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/live-${name}.png` }) : undefined

test('two people post, react, comment and chat live', async ({ browser }) => {
  const problems: string[] = []
  const [one, two] = await Promise.all([enter(browser, ana, problems), enter(browser, bia, problems)])
  const sockets: string[] = []
  two.on('websocket', (socket) => {
    if (socket.url().includes('/socket/')) sockets.push(socket.url())
  })

  const words = `Terra subiu ${id}`
  await one.getByLabel('O que rolou no treino?').fill('rascunho')
  await one.reload()
  await expect(one.getByLabel('O que rolou no treino?')).toHaveText('rascunho')
  await one.waitForLoadState('networkidle')
  await one.getByLabel('O que rolou no treino?').fill(`${words}\n**Terra** com @${bia.username}\nTerra 180kg x 3\nTerra 5x5 90kg`)
  await one.getByLabel('O que rolou no treino?').press('Control+Enter')
  const own = one.getByRole('article').filter({ hasText: words })
  const seen = two.getByRole('article').filter({ hasText: words })
  await expect(own).toBeVisible()
  await expect(one.getByLabel('O que rolou no treino?')).toHaveText('')
  await expect(seen).toBeVisible({ timeout: 3000 })

  await expect(seen.getByRole('link', { name: `@${bia.username}`, exact: true })).toBeVisible()
  await expect(seen.locator('strong')).toHaveText('Terra')
  await expect(seen.getByTitle('5x5 90kg')).toContainText('90 kg 5 × 5')
  await expect(two.locator('canvas[aria-hidden]').and(seen.locator('canvas'))).toHaveCount(0)
  await shot(two, 'rich')
  await seen.getByRole('button', { name: 'Respeito 0' }).click()
  await expect(own.getByRole('button', { name: 'Respeito 1' })).toBeVisible({ timeout: 3000 })
  await expect(one.getByRole('status').filter({ hasText: 'Bia Souza respeitou seu post' })).toBeVisible()

  await own.getByRole('button', { name: 'Comentários 0' }).click()
  await seen.getByRole('button', { name: 'Comentários 0' }).click()
  await seen.getByLabel('Escreva um comentário').pressSequentially('Monstra!')
  await expect(own.getByText('Bia Souza está digitando')).toBeVisible()
  await shot(one, 'typing')
  await seen.getByRole('button', { name: 'Enviar' }).click()
  await expect(own.getByText('Monstra!')).toBeVisible({ timeout: 3000 })
  await expect(own.getByRole('button', { name: 'Comentários 1' })).toBeVisible()
  await expect(seen.getByText('Monstra!')).toHaveCount(1)
  await shot(two, 'comment')
  await own.getByRole('button', { name: 'Apagar comentário' }).click()
  await own.getByRole('button', { name: 'Excluir de vez' }).click()
  await expect(seen.getByText('Monstra!')).toHaveCount(0, { timeout: 3000 })
  await expect(seen.getByRole('button', { name: 'Comentários 0' })).toBeVisible()

  await own.getByRole('button', { name: 'Compartilhar' }).click()
  await expect(own.getByText('Link copiado')).toBeAttached()
  expect(await one.evaluate(() => navigator.clipboard.readText())).toMatch(/\/p\/[0-9a-f-]{36}$/)
  expect(sockets).toHaveLength(0)

  const chat = await api('POST', '/conversations', ana.token, { usernames: [bia.username] })
  await Promise.all([one, two].map((page) => page.goto(`/messages/${chat.id}`)))
  await expect(one.getByText('Online agora')).toBeVisible({ timeout: 6000 })
  await two.getByLabel('Mensagem', { exact: true }).pressSequentially('Bora')
  await expect(one.getByText('Bia Souza está digitando')).toBeVisible()
  await two.getByLabel('Mensagem', { exact: true }).fill('Bora treinar?')
  await two.keyboard.press('Enter')
  await two.getByLabel('Mensagem', { exact: true }).fill('Às 7h')
  await two.keyboard.press('Enter')
  const log = one.locator('ol')
  await expect(log.getByText('Bora treinar?')).toBeVisible({ timeout: 3000 })
  await expect(log.getByText('Às 7h')).toBeVisible()
  await expect(two.getByText('Visto')).toBeVisible({ timeout: 4000 })
  await expect(two.locator('ol').getByText('Às 7h')).toHaveCount(1)
  await shot(one, 'chat')
  await shot(two, 'chat-two')

  await two.goto(`/@${ana.username}`)
  await two.getByRole('link', { name: words }).click()
  await expect(two.getByRole('heading', { name: 'Comentários' })).toBeVisible()
  await two.waitForLoadState('networkidle')
  await one.goto(`/@${ana.username}`)
  await one.waitForLoadState('networkidle')
  await one.getByRole('link', { name: words }).click()
  await one.getByRole('button', { name: 'Opções do post' }).click()
  await one.getByRole('button', { name: 'Excluir post' }).click()
  await one.getByRole('button', { name: 'Excluir de vez' }).click()
  await expect(one).toHaveURL(new RegExp(`/@${ana.username}$`))
  await expect(one.getByText(words)).toHaveCount(0)
  await expect(two.getByText(words)).toHaveCount(0, { timeout: 4000 })
  expect(problems.filter((problem) => !problem.includes('404'))).toEqual([])
})
