import { expect, test, type Page } from '@playwright/test'
import { csrf, letters, signIn } from './account.ts'

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Side navigation' })

async function createProject(page: Page, name: string, key: string) {
  await sidebar(page).getByRole('button', { name: 'New project' }).click()
  await page.getByRole('textbox', { name: /^Name/ }).fill(name)
  await page.getByRole('textbox', { name: /^Key/ }).fill(key)
  await page.getByRole('button', { name: 'Create project' }).click()
  await expect(page).toHaveURL(new RegExp(`/projects/${key}/board$`))
}

async function logInAgain(page: Page, account: { email: string; password: string }) {
  await page.getByRole('button', { name: /^Account:/ }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill(account.email)
  await page.getByLabel('Password').fill(account.password)
  await page.getByRole('button', { name: 'Log in' }).click()
}

test('create a project, then archive it', async ({ page }) => {
  await signIn(page.request)
  const key = `E${letters()}`
  const name = `E2E ${key}`

  await page.goto('/')
  await createProject(page, name, key)
  await expect(sidebar(page).getByRole('link', { name: new RegExp(name) })).toBeVisible()
  await page.getByRole('link', { name: 'All projects' }).click()
  await expect(page.getByRole('main').getByRole('link', { name })).toBeVisible()

  await page.getByRole('button', { name: `Actions for ${name}` }).click()
  await page.getByRole('menuitem', { name: 'Archive' }).click()
  await page.getByRole('button', { name: 'Archive project' }).click()

  await expect(page.getByRole('main').getByRole('link', { name })).toHaveCount(0)
  await expect(sidebar(page).getByRole('link', { name: new RegExp(name) })).toHaveCount(0)
  await page.goto(`/projects/${key}/board`)
  await expect(page.getByRole('heading', { name: 'Project not found' })).toBeVisible()
})

test('log in again lands in the last project, or All projects once it is gone', async ({
  page,
}) => {
  const account = await signIn(page.request)
  const key = `L${letters()}`

  await page.goto('/')
  await createProject(page, `Landing ${key}`, key)

  await logInAgain(page, account)
  await expect(page).toHaveURL(new RegExp(`/projects/${key}/board$`))

  const projects = (await (await page.request.get('/api/projects')).json()) as Array<{
    id: number
    key: string
  }>
  const id = projects.find((p) => p.key === key)?.id
  const archived = await page.request.delete(`/api/projects/${id}`, {
    headers: await csrf(page.request),
  })
  expect(archived.status()).toBe(204)

  await logInAgain(page, account)
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: 'All projects' })).toBeVisible()
})

test('the sidebar and the card menu work from the keyboard', async ({ page }) => {
  await signIn(page.request)
  const key = `K${letters()}`
  const name = `Keys ${key}`
  await page.goto('/')
  await createProject(page, name, key)
  await page.goto('/')

  const menu = page.getByRole('button', { name: `Actions for ${name}` })
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toHaveCount(0)
  await expect(menu).toBeFocused()

  const link = sidebar(page).getByRole('link', { name: new RegExp(name) })
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`/projects/${key}/board$`))
})

test('a long project key never runs under the name or description', async ({ page }) => {
  await signIn(page.request)
  // 10 characters, the longest a key may be, in wide letters.
  const key = `WMWMWW${letters()}`
  const name = `Wide ${key}`
  await page.request.post('/api/projects', {
    headers: await csrf(page.request),
    data: { name, key, description: 'A description long enough to fill the row' },
  })

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const row = page
      .getByRole('main')
      .getByRole('listitem')
      .filter({ has: page.getByRole('link', { name: new RegExp(`^${name} `) }) })
    const keyBox = await row.getByText(key, { exact: true }).boundingBox()
    for (const text of [name, 'A description long enough to fill the row']) {
      const box = await row.getByText(text, { exact: true }).boundingBox()
      expect(keyBox!.x + keyBox!.width, `${text} at ${width}px`).toBeLessThanOrEqual(box!.x)
    }
  }
})
