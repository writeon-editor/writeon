import { expect, test } from '@playwright/test'
import { doc, json, open, paragraph, selectText } from './helpers'

test('the toolbar is one tab stop with arrow-key navigation', async ({ page }) => {
  const editor = await open(page)
  const toolbar = page.getByRole('toolbar', { name: 'Formatting' })
  await expect(toolbar).toBeVisible()

  // Exactly one button is in the tab order.
  const tabbable = toolbar.locator('button[tabindex="0"]')
  await expect(tabbable).toHaveCount(1)

  await editor.click()
  await page.keyboard.press('Shift+Tab')
  const first = page.locator(':focus')
  await expect(first).toHaveAttribute('tabindex', '0')
  const name = await first.getAttribute('aria-label')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator(':focus')).not.toHaveAttribute('aria-label', name ?? '')
  await page.keyboard.press('Home')
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', name ?? '')
})

test('Bold button applies the mark and reports aria-pressed', async ({ page }) => {
  await open(page, doc(paragraph('make this bold')))
  await selectText(page, 'bold')
  const bold = page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Bold', exact: true })
  await expect(bold).toHaveAttribute('aria-pressed', 'false')
  await bold.click()
  await expect(bold).toHaveAttribute('aria-pressed', 'true')
  const runs = (await json(page)).content[0]?.content
  expect(runs?.[1]).toEqual({ type: 'text', text: 'bold', marks: [{ type: 'bold' }] })
})

test('text style menu works from the keyboard', async ({ page }) => {
  await open(page, doc(paragraph('a title')))
  await selectText(page, 'title')
  const trigger = page.getByRole('button', { name: /^Text style/ })
  await trigger.focus()
  await page.keyboard.press('ArrowDown')
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  // The menu moves focus to its first item once open (a frame later).
  // Move with the arrow keys from there, like a keyboard user: focusing an
  // item directly could be overtaken by that move on a slow machine.
  await expect(page.getByRole('menuitemradio', { name: 'Normal text' })).toBeFocused()
  const heading2 = page.getByRole('menuitemradio', { name: 'Heading 2' })
  for (let i = 0; i < 4 && !(await heading2.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('ArrowDown')
  }
  await expect(heading2).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toBeHidden()
  await expect
    .poll(async () => (await json(page)).content[0])
    .toMatchObject({ type: 'heading', attrs: { level: 2 } })
})

test('Mod-k opens the link form; Enter applies the address', async ({ page }) => {
  await open(page, doc(paragraph('see the docs')))
  await selectText(page, 'docs')
  await page.keyboard.press('ControlOrMeta+k')
  const input = page.getByRole('textbox', { name: 'Link address' })
  await expect(input).toBeFocused()
  await input.fill('https://example.com')
  await page.keyboard.press('Enter')
  const runs = (await json(page)).content[0]?.content
  expect(runs?.[1]?.marks?.[0]).toMatchObject({
    type: 'link',
    attrs: { href: 'https://example.com' },
  })
})

test('a javascript: link is refused with a message', async ({ page }) => {
  await open(page, doc(paragraph('click me')))
  await selectText(page, 'me')
  await page.keyboard.press('ControlOrMeta+k')
  const input = page.getByRole('textbox', { name: 'Link address' })
  await input.fill('javascript:alert(1)')
  await page.keyboard.press('Enter')
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(JSON.stringify(await json(page))).not.toContain('javascript:')
})

test('the link form closes on a press elsewhere or on another tool', async ({ page }) => {
  await open(page, doc(paragraph('see the docs')))
  await selectText(page, 'docs')
  const input = page.getByRole('textbox', { name: 'Link address' })

  await page.keyboard.press('ControlOrMeta+k')
  await expect(input).toBeVisible()
  await page.getByRole('heading', { name: 'Editor fixture' }).click()
  await expect(input).toBeHidden()

  await selectText(page, 'docs')
  await page.keyboard.press('ControlOrMeta+k')
  await expect(input).toBeVisible()
  const bold = page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Bold', exact: true })
  await bold.click()
  await expect(input).toBeHidden()
  // The other tool still did its job.
  await expect(bold).toHaveAttribute('aria-pressed', 'true')
})
