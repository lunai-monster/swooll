import { expect, test } from '@playwright/test'

const API = process.env.API_URL ?? 'http://localhost:4000'
const password = 'test-password'
const username = `edi_${Date.now().toString(36)}`

async function api(method: string, path: string, body: unknown, token?: string) {
  const headers = { 'content-type': 'application/json', 'x-forwarded-proto': 'https', ...(token && { authorization: `Bearer ${token}` }) }
  const response = await fetch(`${API}/api/v1${path}`, { method, headers, body: JSON.stringify(body) })
  if (!response.ok) throw new Error(`${method} ${path} ${response.status}`)
  const text = await response.text()
  return text ? JSON.parse(text).data : null
}

let token = ''
test.beforeAll(async () => {
  const person = { username, name: 'Edi Rocha', email: `${username}@example.com`, password, birth_date: '1995-03-15', accept_terms: true }
  token = (await api('POST', '/auth/register', person)).token
})
test.afterAll(async () => {
  if (token) await api('DELETE', '/me', { password }, token)
})

test('markdown becomes blocks while typing', async ({ page }) => {
  await page.goto('/login?redirect=/new')
  await page.waitForLoadState('networkidle')
  await page.getByLabel('E-mail ou nome de usuário').fill(username)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  const editor = page.getByRole('textbox', { name: 'O que rolou no treino?' })
  const { keyboard } = page
  const written = () =>
    page.evaluate(() => Object.entries(localStorage).find(([key]) => key.startsWith('swooll.draft'))?.[1] ?? '')

  await editor.click()
  await keyboard.type('# Perna\n/check')
  await expect(page.getByRole('option', { name: 'Checklist' })).toHaveAttribute('aria-selected', 'true')
  await keyboard.press('Enter')
  await keyboard.type('água\nsono\n\nFoi **muito** bom')
  expect(await written()).toBe('# Perna\n- [ ] água\n- [ ] sono\nFoi **muito** bom')
  await expect(editor.getByText('#', { exact: true })).toHaveCount(0)
  await keyboard.type(' demais')
  await keyboard.press('Control+b')
  await keyboard.type(' sem dor')
  await expect(page.getByRole('button', { name: 'Negrito' })).toHaveAttribute('aria-pressed', 'true')
  expect(await written()).toContain('demais **sem dor**')
  for (let letter = 0; letter < 8; letter++) {
    await keyboard.press('Backspace')
    expect(await editor.innerText()).not.toMatch(/[*#[\]]/)
  }

  await editor.locator('.box').first().click({ position: { x: 8, y: 14 } })
  expect(await written()).toContain('- [x] água')
  await keyboard.press('Control+z')
  expect(await written()).toContain('- [ ] água')
  await keyboard.press('Control+Shift+z')

  await editor.click()
  await keyboard.press('Control+End')
  await keyboard.type('\nx\ny\nz')
  await keyboard.press('Shift+ArrowUp')
  await keyboard.press('Shift+ArrowUp')
  await keyboard.press('Backspace')
  await keyboard.press('Backspace')
  await keyboard.press('Backspace')
  expect(await written()).toBe('# Perna\n- [x] água\n- [ ] sono\nFoi **muito** bom demais')

  await page.getByRole('button', { name: 'Publicar post' }).click()
  await expect(page).toHaveURL(/\/p\//)
  const post = page.getByRole('article')
  await expect(post.getByRole('heading', { name: 'Perna' })).toBeVisible()
  await expect(post.locator('strong')).toHaveText('muito')
  await expect(post.getByRole('img', { name: '✓' })).toBeVisible()
  if (process.env.SHOTS) {
    await expect(post.locator('canvas')).toHaveCount(0)
    await page.screenshot({ path: `${process.env.SHOTS}/editor.png` })
  }
})
