import { expect, test } from '@playwright/test'
import { caretAtEnd, doc, json, open, paragraph, selectText } from './helpers'

test('slash menu filters and inserts a heading', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('/head')
  const list = page.getByRole('listbox', { name: 'Commands' })
  await expect(list).toBeVisible()
  // The editor keeps focus and points at the highlighted option.
  await expect(editor).toBeFocused()
  await expect(editor).toHaveAttribute('aria-activedescendant', /.+/)
  await page.keyboard.press('Enter')
  await expect(list).toBeHidden()
  const [first] = (await json(page)).content
  expect(first?.type).toBe('heading')
  expect(JSON.stringify(first)).not.toContain('/head')
})

test('Escape closes the slash menu and keeps the text', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('/ta')
  await expect(page.getByRole('listbox', { name: 'Commands' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox', { name: 'Commands' })).toBeHidden()
  await expect(editor).toHaveText('/ta')
})

test('@ mentions a person', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('Hi @gra')
  const list = page.getByRole('listbox', { name: 'People' })
  await expect(list.getByRole('option')).toHaveCount(1)
  await page.keyboard.press('Enter')
  const runs = (await json(page)).content[0]?.content
  expect(runs?.[1]).toMatchObject({
    type: 'mention',
    attrs: { id: 'u3', label: 'Grace Hopper' },
  })
})

test('selection bubble: Alt+F10 moves in, Escape comes back', async ({ page }) => {
  const editor = await open(page, doc(paragraph('select me please')))
  await selectText(page, 'me')
  const bubble = page.getByRole('toolbar', { name: 'Selected text' })
  await expect(bubble).toBeVisible()
  await page.keyboard.press('Alt+F10')
  await expect(bubble.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(editor).toBeFocused()
})

test('image dialog inserts an image with alt text', async ({ page }) => {
  await open(page, doc(paragraph('text')))
  await caretAtEnd(page)
  const toolbar = page.getByRole('toolbar', { name: 'Formatting' })
  await toolbar.getByRole('button', { name: 'Image', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Add by address' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('textbox', { name: 'Image address' }).fill('https://example.com/a.png')
  await dialog.getByRole('textbox', { name: 'Alternative text' }).fill('A cat')
  await dialog.getByRole('button', { name: 'Insert' }).click()
  await expect(dialog).toBeHidden()
  expect(JSON.stringify(await json(page))).toContain('"alt":"A cat"')
})

test('an image without alt text is refused until described', async ({ page }) => {
  await open(page, doc(paragraph('text')))
  await caretAtEnd(page)
  await page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Image', exact: true })
    .click()
  await page.getByRole('menuitem', { name: 'Add by address' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: 'Image address' }).fill('https://example.com/a.png')
  await dialog.getByRole('button', { name: 'Insert' }).click()
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('textbox', { name: 'Alternative text' })).toHaveAttribute(
    'aria-invalid',
    'true',
  )
})

test('uploading a file inserts the returned image', async ({ page }) => {
  await open(page, doc(paragraph('text')))
  await caretAtEnd(page)
  await page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Image', exact: true })
    .click()
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('menuitem', { name: 'Upload from device' }).click()
  await (await chooser).setFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64',
    ),
  })
  await expect.poll(async () => JSON.stringify(await json(page))).toContain('/pixel.png')
  expect(await page.evaluate(() => window.writeon.uploads)).toEqual(['photo.png'])
})

test('table: insert, then add a row from the table menu', async ({ page }) => {
  await open(page, doc(paragraph('')))
  await caretAtEnd(page)
  const toolbar = page.getByRole('toolbar', { name: 'Formatting' })
  await toolbar.getByRole('button', { name: /^(Table|Insert table)$/ }).click()
  const rows = async () =>
    (await json(page)).content.find((node) => node.type === 'table')?.content?.length ?? 0
  const before = await rows()
  expect(before).toBeGreaterThan(0)
  await toolbar.getByRole('button', { name: /^Table/ }).click()
  await page.getByRole('menuitem', { name: 'Add row below' }).click()
  expect(await rows()).toBe(before + 1)
})

test('task list: toolbar toggle and checkbox click', async ({ page }) => {
  await open(page, doc(paragraph('buy milk')))
  await caretAtEnd(page)
  await page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Task list', exact: true })
    .click()
  const checkbox = page.getByRole('checkbox')
  await expect(checkbox).toHaveCount(1)
  await checkbox.click()
  await expect.poll(async () => JSON.stringify(await json(page))).toContain('"checked":true')
})

test('alignment menu: keyboard only, the button shows the alignment', async ({ page }) => {
  const editor = await open(page, doc(paragraph('Some text to justify.')))
  await editor.click()
  const align = page.getByRole('button', { name: /^Text alignment/ })
  await expect(align).toHaveAccessibleName('Text alignment: Align left')
  // Into the toolbar and along to the alignment menu with the keyboard.
  await align.focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('menu', { name: 'Text alignment' })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('menuitemradio', { name: 'Align left' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(menu).toBeHidden()
  expect((await json(page)).content[0]?.attrs?.align).toBe('justify')
  await expect(align).toHaveAccessibleName('Text alignment: Justify')
})

test('text colour menu: palette with swatches, then back to default', async ({ page }) => {
  await open(page, doc(paragraph('Some words in colour.')))
  await selectText(page, 'words')
  await page.getByRole('button', { name: /^Text color/ }).click()
  const menu = page.getByRole('menu', { name: 'Text color' })
  await expect(menu.getByRole('menuitemradio')).toHaveText(['Default color', 'Red'])
  await menu.getByRole('menuitemradio', { name: 'Red' }).click()
  const marked = (await json(page)).content[0]?.content?.find((run) => run.text === 'words')
  expect(marked?.marks).toEqual([{ type: 'textColor', attrs: { color: 'brand' } }])
  await expect(page.locator('.ProseMirror span[data-color="brand"]')).toHaveText('words')

  await page.getByRole('button', { name: /^Text color/ }).click()
  await menu.getByRole('menuitemradio', { name: 'Default color' }).click()
  await expect(page.locator('.ProseMirror span[data-color]')).toHaveCount(0)
})
