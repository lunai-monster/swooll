import { type Browser, expect, type Page, test } from '@playwright/test'

const API = process.env.API_URL ?? 'http://localhost:4000'
const password = 'test-password'
const id = Date.now().toString(36)
const ana = { username: `dona_${id}`, name: 'Dona Lima', token: '' }
const bia = { username: `vis_${id}`, name: 'Vis Souza', token: '' }

async function api(method: string, path: string, token?: string, body?: unknown) {
  const headers = { 'content-type': 'application/json', 'x-forwarded-proto': 'https', ...(token && { authorization: `Bearer ${token}` }) }
  const response = await fetch(`${API}/api/v1${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
  if (!response.ok) throw new Error(`${method} ${path} ${response.status}`)
  const text = await response.text()
  return text ? JSON.parse(text).data : null
}

test.beforeAll(async () => {
  for (const person of [ana, bia]) {
    const { username, name } = person
    const data = { username, name, email: `${username}@example.com`, password, birth_date: '1995-03-15', accept_terms: true }
    person.token = (await api('POST', '/auth/register', undefined, data)).token
  }
  await api('PUT', `/users/${ana.username}/follow`, bia.token)
})
test.afterAll(async () => {
  for (const { token } of [ana, bia]) if (token) await api('DELETE', '/me', token, { password })
})

async function enter(browser: Browser, username: string, problems: string[]) {
  const context = await browser.newContext({ locale: 'pt-BR', permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
  await page.goto('/login?redirect=/')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail ou nome de usuário').fill(username)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.locator('[data-feed=list]')).toBeVisible()
  await page.waitForLoadState('networkidle')
  return page
}

const shot = async (page: Page, name: string) => {
  if (!process.env.SHOTS) return
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${process.env.SHOTS}/m-${name}.png` })
}

test('an author manages a post, and a reader reports and blocks', async ({ browser }) => {
  const problems: string[] = []
  const post = await api('POST', '/posts', ana.token, { body: 'Agachei **100** hoje', visibility: 'public' })
  const gone = await api('POST', '/posts', ana.token, { body: 'Esse vai sumir', visibility: 'public' })
  const [one, two] = await Promise.all([enter(browser, ana.username, problems), enter(browser, bia.username, problems)])
  const card = (page: Page, which: { id: string }) => page.locator(`[data-entry="${which.id}"]`)
  const options = (page: Page, which = post) => card(page, which).getByRole('button', { name: 'Opções do post' }).click()

  await options(one)
  await shot(one, 'root')
  await one.getByRole('button', { name: 'Copiar link' }).click()
  await expect(one.getByText('Link copiado').first()).toBeAttached()
  expect(await one.evaluate(() => navigator.clipboard.readText())).toContain(`/p/${post.id}`)
  await expect(one.getByRole('dialog')).toBeHidden()

  await options(one)
  await one.getByRole('button', { name: 'Editar texto' }).click()
  const editor = one.getByRole('textbox', { name: 'Editar texto' })
  await expect(editor).toHaveText(/Agachei/)
  await one.keyboard.type(' e foi leve')
  await expect(one.getByRole('dialog')).toHaveCount(0)
  await shot(one, 'edit')
  await one.keyboard.press('Escape')
  await expect(one.getByText('Você tem mudanças não salvas.')).toBeVisible()
  await one.getByRole('button', { name: 'Continuar editando' }).click()
  await one.getByRole('button', { name: 'Salvar' }).click()
  await expect(editor).toHaveCount(0)
  await expect(card(one, post)).toContainText('Agachei 100 hoje e foi leve')
  await expect(card(two, post)).toContainText('e foi leve', { timeout: 3000 })
  await expect(card(two, post)).toContainText('editado')

  await options(one)
  await one.getByRole('button', { name: 'Só você' }).click()
  await expect(card(two, post)).toHaveCount(0, { timeout: 3000 })
  await shot(one, 'private')
  await one.getByRole('button', { name: 'Todos', exact: true }).click()
  await expect(one.getByRole('button', { name: 'Todos', exact: true })).toBeEnabled()
  await one.keyboard.press('Escape')

  await options(one, gone)
  await card(one, gone).getByRole('button', { name: 'Excluir post' }).click()
  await shot(one, 'delete')
  await one.getByRole('button', { name: 'Excluir de vez' }).click()
  await expect(card(one, gone)).toHaveCount(0)
  await expect(card(two, gone)).toHaveCount(0, { timeout: 3000 })

  await two.reload()
  await two.waitForLoadState('networkidle')
  await options(two)
  await expect(two.getByRole('button', { name: 'Excluir post' })).toHaveCount(0)
  await shot(two, 'other')
  await two.getByRole('button', { name: 'Denunciar post' }).click()
  await shot(two, 'reasons')
  await two.getByRole('button', { name: 'Spam ou golpe' }).click()
  await expect(two.getByText('Denúncia enviada')).toBeVisible()
  await shot(two, 'reported')
  await two.keyboard.press('Escape')
  await options(two)
  await two.getByRole('button', { name: `Bloquear @${ana.username}` }).click()
  await shot(two, 'block')
  await two.getByRole('button', { name: 'Bloquear', exact: true }).click()
  await expect(card(two, post)).toHaveCount(0)
  await two.goto('/settings')
  await two.waitForLoadState('networkidle')
  await shot(two, 'settings')
  await two.getByRole('button', { name: 'Desbloquear' }).click()
  await expect(two.getByText('Pessoas bloqueadas')).toHaveCount(0)
  expect(problems.filter((problem) => !problem.includes('404'))).toEqual([])
})
