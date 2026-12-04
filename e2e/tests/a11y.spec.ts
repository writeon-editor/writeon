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

/**
 * The suggestion list follows the combobox pattern: focus stays in the editor,
 * which points at the highlighted option (aria-activedescendant) and scrolls
 * it into view. axe exempts such a popup from scrollable-region-focusable only
 * when its controller has role="combobox"; the editor is a multi-line textbox,
 * so the rule is skipped for the list the editor controls, and the test
 * "slash menu open and scrolling" checks what the rule is about instead.
 */
async function controlledList(page: Page): Promise<string | null> {
  const id = await page.locator('.ProseMirror').getAttribute('aria-controls')
  return id ? `#${id}` : null
}

/** axe on the whole page, WCAG 2.0–2.2 A and AA rules. */
async function audit(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const list = await controlledList(page)
  const summary = result.violations
    .map((v) => ({
      ...v,
      nodes: v.nodes.filter(
        (n) => !(v.id === 'scrollable-region-focusable' && n.target.join(' ') === list),
      ),
    }))
    .filter((v) => v.nodes.length > 0)
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)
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

test('highlight menu open', async ({ page }) => {
  await open(page, sample)
  await selectText(page, 'words')
  await page.getByRole('button', { name: /^Highlight/ }).click()
  await expect(page.getByRole('menu', { name: 'Highlight' })).toBeVisible()
  await audit(page)
})

for (const theme of ['light', 'dark']) {
  test(`highlighted text in every colour (${theme})`, async ({ page }) => {
    const colors = ['yellow', 'green', 'blue', 'pink']
    const highlighted = doc({
      type: 'paragraph',
      content: colors.map((color) => ({
        type: 'text',
        text: `${color} `,
        marks: [{ type: 'highlight', attrs: { color } }],
      })),
    })
    await open(page, highlighted)
    if (theme === 'dark') {
      await page.goto(`/?theme=dark&doc=${encodeURIComponent(JSON.stringify(highlighted))}`)
      await page.waitForFunction(() => window.writeon !== undefined)
    }
    await expect(page.locator('.ProseMirror mark')).toHaveCount(4)
    await audit(page)
  })
}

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

test('selected image with its menu open', async ({ page }) => {
  const editor = await open(
    page,
    doc(paragraph('before'), {
      type: 'image',
      attrs: { src: '/photo.png', alt: 'A photo', title: null, width: 200, height: 150 },
    }),
  )
  await editor.locator('img').click()
  await expect(editor.locator('.writeon-image-handle')).toHaveCount(6)
  await page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: /^Image options/ })
    .click()
  await expect(page.getByRole('menuitemradio', { name: 'Original size' })).toBeVisible()
  await audit(page)
})

test('slash menu open', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('/')
  await expect(page.getByRole('listbox', { name: 'Commands' })).toBeVisible()
  await audit(page)
})

test('slash menu open and scrolling', async ({ page }) => {
  const editor = await open(page)
  // A short list, as with a large font: the list scrolls.
  await page.addStyleTag({ content: '.writeon-suggest { max-height: 5rem !important; }' })
  await editor.click()
  await page.keyboard.type('/')
  const list = page.getByRole('listbox', { name: 'Commands' })
  await expect(list).toBeVisible()
  expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
  // The keyboard reaches the last option, scrolled into view; focus stays in the editor.
  await page.keyboard.press('ArrowUp')
  await expect(list.getByRole('option').last()).toBeInViewport()
  await expect(editor).toBeFocused()
  await audit(page)
})

test('selection bubble open', async ({ page }) => {
  await open(page, sample)
  await selectText(page, 'words')
  await expect(page.getByRole('toolbar', { name: 'Selected text' })).toBeVisible()
  await audit(page)
})
