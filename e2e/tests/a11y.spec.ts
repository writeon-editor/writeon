import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { caretAtEnd, doc, open, paragraph, selectText } from './helpers'

const sample = doc(
  { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Title' }] },
  paragraph('Some text with words to select.'),
  {
    type: 'bulletList',
    content: [{ type: 'listItem', content: [paragraph('an item')] }],
  },
)

/** axe on the whole page, WCAG 2.0–2.2 A and AA rules. */
async function audit(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const summary = result.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
  )
  expect(summary).toEqual([])
}

for (const theme of ['light', 'dark']) {
  test(`empty editor (${theme})`, async ({ page }) => {
    await open(page)
    if (theme === 'dark') await page.goto('/?theme=dark')
    await page.waitForFunction(() => window.writeon !== undefined)
    await audit(page)
  })
}

test('editor with content', async ({ page }) => {
  await open(page, sample)
  await audit(page)
})

test('text style menu open', async ({ page }) => {
  await open(page, sample)
  await page.getByRole('button', { name: /^Text style/ }).click()
  await expect(page.getByRole('menu')).toBeVisible()
  await audit(page)
})

test('text colour menu open', async ({ page }) => {
  await open(page, sample)
  await selectText(page, 'words')
  await page.getByRole('button', { name: /^Text color/ }).click()
  await expect(page.getByRole('menu', { name: 'Text color' })).toBeVisible()
  await audit(page)
})

test('link form open', async ({ page }) => {
  await open(page, sample)
  await selectText(page, 'words')
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('textbox', { name: 'Link address' })).toBeVisible()
  await audit(page)
})

test('image dialog open', async ({ page }) => {
  await open(page, sample)
  await caretAtEnd(page)
  await page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Image', exact: true })
    .click()
  await page.getByRole('menuitem', { name: 'Add by address' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await audit(page)
})

test('slash menu open', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('/')
  await expect(page.getByRole('listbox', { name: 'Commands' })).toBeVisible()
  await audit(page)
})

test('selection bubble open', async ({ page }) => {
  await open(page, sample)
  await selectText(page, 'words')
  await expect(page.getByRole('toolbar', { name: 'Selected text' })).toBeVisible()
  await audit(page)
})
