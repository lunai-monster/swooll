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
  if (bia.token) await api('DELETE', '/me', bia.token, { password })
  for (const circle of opened) await api('DELETE', `/circles/${circle}`, ana.token).catch(() => {})
  if (ana.token) await api('DELETE', '/me', ana.token, { password })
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
  for (const page of [first, second]) {
    await page.waitForLoadState('networkidle')
    const map = page.getByRole('button', { name: 'Salão', exact: true })
    await map.click()
    await expect(map).toHaveAttribute('aria-pressed', 'true')
  }
  for (const page of [first, second]) await expect(page.getByRole('button', { name: 'Reagir com 🔥' })).toBeEnabled()
  const title = `Agachar todo dia ${id}`
  const submit = first.locator('form').getByRole('button', { name: 'Abrir roda', exact: true })

  await first.getByRole('button', { name: 'Abrir roda' }).click()
  await first.getByLabel('Título').fill(title)
  await submit.click()
  await expect(first).toHaveURL(/c=/)
  opened.push(new URL(first.url()).searchParams.get('c') ?? '')

  await second.getByRole('button', { name: 'Abrir roda' }).click()
  await second.getByLabel('Título').fill(`agachar ${id}`)
  await expect(second.getByText('Já estão falando disso')).toBeVisible()
  await shot(second, 'alike')
  await second.getByRole('listitem').filter({ hasText: title }).getByRole('button').first().click()
  await expect(first.getByText('2 pessoas aqui').first()).toBeVisible()

  const write = (page: Page) => page.getByRole('textbox', { name: `Fale em ${title}` })
  const remark = (page: Page, words: string) => page.locator('[data-remark]').filter({ hasText: words })
  await write(first).pressSequentially('Fiz 100kg x 5 hoje e **nao doeu**')
  await expect(second.getByText('Ana Lima está digitando')).toBeVisible()
  await write(first).press('Enter')
  await expect(remark(second, 'nao doeu')).toBeVisible()
  await expect(remark(second, 'nao doeu')).not.toContainText('**')
  await expect(write(first)).toHaveText('')

  await remark(second, 'nao doeu').hover()
  await remark(second, 'nao doeu').getByRole('button', { name: 'Reagir com 🔥' }).click()
  await expect(remark(first, 'nao doeu').getByRole('button', { name: '🔥, 1 pessoa' })).toBeVisible()
  await remark(first, 'nao doeu').getByRole('button', { name: '🔥, 1 pessoa' }).click()
  await expect(remark(second, 'nao doeu').getByRole('button', { name: '🔥, 2 pessoas' })).toBeVisible()

  await remark(second, 'nao doeu').getByRole('button', { name: 'Responder' }).click()
  await write(second).pressSequentially('Monstra!')
  await write(second).press('Shift+Enter')
  await write(second).pressSequentially('Amanha tem mais')
  await write(second).press('Enter')
  const reply = remark(first, 'Monstra!')
  await expect(reply.getByRole('button', { name: /Fiz 100/ })).toBeVisible()
  await expect(reply).toContainText('Amanha tem mais')

  await write(second).press('ArrowUp')
  const rewrite = second.getByRole('textbox', { name: 'Editar' })
  await rewrite.press('End')
  await rewrite.pressSequentially(', certeza')
  await rewrite.press('Enter')
  await expect(remark(first, 'mais, certeza')).toContainText('editada')

  const photo = await first.screenshot({ clip: { x: 0, y: 0, width: 640, height: 400 } })
  await first.getByLabel('Adicionar fotos ou vídeo').setInputFiles({ name: 'treino.png', mimeType: 'image/png', buffer: photo })
  await first.getByRole('button', { name: 'Enviar' }).click()
  await expect(second.getByRole('button', { name: 'Ampliar foto' })).toBeVisible()
  await second.waitForTimeout(500)
  await shot(first, 'talk')
  await second.getByRole('button', { name: 'Ampliar foto' }).click()
  await expect(second.getByRole('dialog').getByRole('img')).toBeVisible()
  await second.getByRole('button', { name: 'Fechar foto' }).click()

  await second.getByRole('button', { name: 'Voltar', exact: true }).click()
  await second.getByRole('button', { name: 'Reagir com 🔥' }).click()
  await write(first).pressSequentially('Alguem ai treina de noite?')
  await write(first).press('Enter')
  await expect(second.locator('.echo')).toContainText('treina de noite')
  const listed = second.getByRole('listitem').filter({ hasText: title })
  await expect(listed).toContainText('Não lida')
  await second.waitForTimeout(500)
  await shot(second, 'echo')
  await listed.getByRole('button').first().click()
  await expect(second.getByText('Novas', { exact: true })).toBeVisible()
  await expect(listed).not.toContainText('Não lida')

  const late = remark(first, 'treina de noite')
  await late.hover()
  await late.getByRole('button', { name: 'Abrir roda daqui' }).click()
  await first.getByLabel('Título').fill(`Treino noturno ${id}`)
  await submit.click()
  await expect(first.getByText('Nasceu de uma fala de Ana Lima')).toBeVisible()
  opened.push(new URL(first.url()).searchParams.get('c') ?? '')
  await expect(remark(second, 'treina de noite').getByRole('link', { name: /Treino noturno/ })).toBeVisible()
  await shot(second, 'branch')

  await second.setViewportSize({ width: 390, height: 844 })
  await second.waitForTimeout(700)
  await shot(second, 'phone')
  await first.getByRole('button', { name: 'Fechar roda' }).click()
  await expect(second.getByRole('link', { name: /Treino noturno/ })).toHaveCount(0)

  await remark(first, 'nao doeu').waitFor({ state: 'detached' })
  await first.getByRole('listitem').filter({ hasText: title }).getByRole('button').first().click()
  await remark(first, 'treina de noite').hover()
  await remark(first, 'treina de noite').getByRole('button', { name: 'Apagar', exact: true }).click()
  await first.getByRole('button', { name: 'Apagar?' }).click()
  await expect(remark(second, 'treina de noite')).toHaveCount(0)
  await write(first).press('Alt+ArrowDown')
  await expect(write(first)).toHaveCount(0)
  expect(problems).toEqual([])
})

test('every topic is a chat already open, with threads beside it', async ({ browser }) => {
  const problems: string[] = []
  const [first, second] = await Promise.all([enter(browser, ana, problems), enter(browser, bia, problems)])
  const topics = (page: Page) => page.getByRole('navigation', { name: 'Tópicos' })
  const said = (page: Page, words: string) => page.locator('[data-remark]').filter({ hasText: words })
  await Promise.all([first.goto('/floor'), second.goto('/floor?topic=nutrition')])
  await first.waitForLoadState('networkidle')
  await topics(first).getByRole('link', { name: 'Alimentação' }).click()
  for (const page of [first, second]) await expect(page.getByRole('textbox', { name: 'Fale em Alimentação' })).toBeVisible()
  await first.waitForTimeout(700)
  await shot(first, 'forum-empty')

  const hello = `Frango, arroz e o que mais? ${id}`
  await first.getByRole('textbox', { name: 'Fale em Alimentação' }).pressSequentially(hello)
  await first.keyboard.press('Enter')
  await expect(said(second, hello)).toBeVisible()
  await second.getByRole('textbox', { name: 'Fale em Alimentação' }).pressSequentially(`Legumes! ${id}`)
  await second.keyboard.press('Enter')
  await expect(said(first, `Legumes! ${id}`)).toBeVisible()
  await expect(topics(first).getByRole('link', { name: 'Alimentação' })).toContainText('Bia: Legumes!')
  await first.waitForTimeout(700)
  await shot(first, 'forum-talk')

  const ask = 'Quem faz no domingo? Quero deixar a semana inteira pronta sem enjoar na quarta-feira.'
  const title = `Marmita da semana ${id}`
  const row = (page: Page) => page.getByRole('list', { name: 'Assuntos' }).getByRole('listitem').filter({ hasText: title })
  await first.getByRole('button', { name: 'Novo assunto' }).click()
  await first.getByLabel('Título').fill(title)
  await expect(first.getByRole('radio', { name: 'Alimentação' })).toBeChecked()
  await first.getByRole('textbox', { name: 'Conte mais' }).pressSequentially(ask)
  await first.waitForTimeout(500)
  await shot(first, 'forum-new')
  await first.getByRole('button', { name: 'Publicar' }).click()
  await expect(said(first, ask)).toBeVisible()
  opened.push(new URL(first.url()).searchParams.get('c') ?? '')
  await expect(row(second)).toContainText('Quem faz no domingo?')
  for (const page of [first, second])
    expect(await page.evaluate(() => document.querySelector('main section')?.scrollWidth === document.querySelector('main section')?.clientWidth)).toBe(true)
  await row(second).getByRole('button').click()
  await second.getByRole('textbox', { name: `Fale em ${title}` }).pressSequentially('Eu!')
  await second.keyboard.press('Enter')
  await expect(said(first, 'Eu!')).toBeVisible()
  await first.waitForTimeout(600)
  await shot(first, 'forum-thread')
  await first.getByRole('button', { name: 'Voltar', exact: true }).click()
  await expect(said(first, hello)).toBeVisible()
  await first.keyboard.press('Alt+ArrowDown')
  await expect(first.getByRole('textbox', { name: 'Fale em Descanso e dor' })).toBeVisible()
  await expect(row(first)).toHaveCount(0)
  await topics(second).getByRole('link', { name: 'Alimentação' }).click()

  for (const [page, words] of [[first, hello], [second, `Legumes! ${id}`]] as const) {
    await topics(page).getByRole('link', { name: 'Alimentação' }).click()
    await said(page, words).hover()
    await said(page, words).getByRole('button', { name: 'Apagar', exact: true }).click()
    await said(page, words).getByRole('button', { name: 'Apagar?' }).click()
    await expect(said(page, words)).toHaveCount(0)
  }
  await first.setViewportSize({ width: 390, height: 844 })
  await first.goto('/floor?topic=progress')
  await expect(topics(first).getByRole('link', { name: 'Evolução' })).toBeInViewport({ ratio: 1 })
  await first.waitForTimeout(700)
  await shot(first, 'forum-phone')
  await first.getByRole('button', { name: /^Assuntos/ }).click()
  await first.waitForTimeout(500)
  await shot(first, 'forum-phone-threads')
  expect(problems).toEqual([])
})

test('chat polls, search, links and calls', async ({ browser }) => {
  const problems: string[] = []
  const [first, second] = await Promise.all([enter(browser, ana, problems), enter(browser, bia, problems)])
  const said = (page: Page, words: string) => page.locator('[data-remark]').filter({ hasText: words })
  const title = `Enquete da semana ${id}`
  await first.goto('/floor?topic=gear')
  await first.waitForLoadState('networkidle')
  await first.getByRole('button', { name: 'Novo assunto' }).click()
  await first.getByLabel('Título').fill(title)
  await first.getByRole('textbox', { name: 'Conte mais' }).pressSequentially(`Magnesio ou grip? ${id}`)
  await first.getByRole('button', { name: 'Publicar' }).click()
  await expect(said(first, 'Magnesio ou grip')).toBeVisible()
  const circle = new URL(first.url()).searchParams.get('c') ?? ''
  opened.push(circle)

  await expect(first.getByRole('list', { name: 'Assuntos' }).getByRole('listitem').filter({ hasText: title })).toContainText('1 fala')
  await first.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await first.waitForTimeout(300)
  await shot(first, 'extras')
  await first.getByRole('button', { name: 'Enquete', exact: true }).click()
  await first.getByRole('textbox', { name: 'Faça a pergunta' }).pressSequentially('Qual dia pesa mais?')
  await first.getByRole('textbox', { name: 'Opção 1' }).fill('Segunda')
  await first.getByRole('textbox', { name: 'Opção 1' }).press('Enter')
  await first.keyboard.type('Quarta')
  await first.getByRole('textbox', { name: 'Opção 3' }).fill('Sexta')
  await shot(first, 'poll-draft')
  await first.getByRole('button', { name: 'Enviar' }).click()
  await expect(said(first, 'Qual dia pesa mais?')).toContainText('Ninguém votou ainda')

  await second.goto(`/floor?c=${circle}`)
  await second.waitForLoadState('networkidle')
  await said(second, 'Qual dia').getByRole('button', { name: /^Sexta/ }).click()
  await expect(said(first, 'Qual dia')).toContainText('1 voto')
  await said(first, 'Qual dia').getByRole('button', { name: /^Segunda/ }).click()
  await expect(said(second, 'Qual dia')).toContainText('2 votos')
  await said(second, 'Qual dia').getByRole('button', { name: /^Segunda/ }).click()
  await expect(said(first, 'Qual dia').getByRole('button', { name: /^Segunda/ })).toContainText('100%')
  await expect(said(second, 'Qual dia').getByRole('button', { name: /^Segunda/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(said(first, 'Qual dia').getByRole('button', { name: 'Editar' })).toHaveCount(0)

  await first.getByRole('button', { name: 'Buscar nesta conversa' }).click()
  await first.getByRole('searchbox', { name: 'Buscar nesta conversa' }).fill('MAGNESIO')
  const finder = first.getByRole('region', { name: 'Buscar nesta conversa' })
  await expect(finder.getByRole('listitem')).toHaveCount(1)
  await shot(first, 'finder')
  await finder.getByRole('listitem').getByRole('button').click()
  await expect(finder).toHaveCount(0)
  await expect(said(first, 'Magnesio')).toHaveClass(/found/)

  await first.goto('/explore')
  await first.waitForLoadState('networkidle')
  const box = second.getByRole('textbox', { name: `Fale em ${title}` })
  await box.pressSequentially(`Fecha comigo @${ana.username}`)
  await second.keyboard.press('Escape')
  await second.keyboard.press('Enter')
  const call = first.getByRole('status').getByRole('link', { name: /mencionou você nas Rodas/ })
  await expect(call).toBeVisible()
  await shot(first, 'call')
  await call.click()
  await expect(said(first, 'Fecha comigo')).toBeVisible()
  await expect(said(first, 'Fecha comigo')).toHaveClass(/found/)
  await expect(first).not.toHaveURL(/m=/)
  await expect(first.getByRole('link', { name: 'Atividade' }).last()).toHaveText('')
  await first.waitForTimeout(600)
  await shot(first, 'poll')
  await first.setViewportSize({ width: 390, height: 844 })
  await first.waitForTimeout(500)
  await shot(first, 'poll-phone')
  expect(problems).toEqual([])
})
