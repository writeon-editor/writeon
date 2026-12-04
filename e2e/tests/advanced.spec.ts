import { expect, type Locator, type Page, test } from '@playwright/test'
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

// photo.png is 400 × 300.
const image = (attrs: Record<string, unknown> = {}) => ({
  type: 'image',
  attrs: { src: '/photo.png', alt: 'A photo', title: null, width: null, height: null, ...attrs },
})
const imageAttrs = async (page: Page) =>
  (await json(page)).content.find((node) => node.type === 'image')?.attrs

async function openWithImage(page: Page, attrs: Record<string, unknown>) {
  const editor = await open(page, doc(paragraph('before'), image(attrs), paragraph('after')))
  const img = editor.locator('img')
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(400)
  await img.click() // selects the image
  const handle = (name: string) => editor.locator(`.writeon-image-handle[data-handle="${name}"]`)
  for (const name of ['nw', 'ne', 'sw', 'se', 'w', 'e']) await expect(handle(name)).toBeVisible()
  return { editor, img, handle, label: editor.locator('.writeon-image-size') }
}

async function dragBy(page: Page, handle: Locator, dx: number, dy: number, release = true) {
  const box = await handle.boundingBox()
  if (!box) throw new Error('handle not shown')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 5 })
  if (release) await page.mouse.up()
}

const shownWidth = async (img: Locator) => Math.round((await img.boundingBox())?.width ?? 0)

test('image: drag a corner to resize, with the size shown, in one undo step', async ({ page }) => {
  const { editor, img, handle, label } = await openWithImage(page, { width: 300, height: 225 })
  await expect(label).toBeHidden()
  await dragBy(page, handle('se'), -100, -10, false)
  // A live preview while dragging; the document changes on release.
  await expect.poll(() => shownWidth(img)).toBe(200)
  await expect(label).toHaveText('200 × 150 · 50%')
  expect(await imageAttrs(page)).toMatchObject({ width: 300, height: 225 })
  await page.mouse.up()
  await expect(label).toBeHidden()
  expect(await imageAttrs(page)).toMatchObject({ width: 200, height: 150, alt: 'A photo' })
  await expect(editor).toBeFocused()
  await page.keyboard.press('ControlOrMeta+z')
  expect(await imageAttrs(page)).toMatchObject({ width: 300, height: 225 })
})

test('image: every corner and side resizes, outwards is wider', async ({ page }) => {
  const { handle } = await openWithImage(page, { width: 200, height: 150 })
  // Top-left corner, up and to the left: the larger of the two moves counts.
  await dragBy(page, handle('nw'), -20, -45)
  expect(await imageAttrs(page)).toMatchObject({ width: 260, height: 195 })
  await dragBy(page, handle('ne'), 30, 0)
  expect(await imageAttrs(page)).toMatchObject({ width: 290, height: 218 })
  await dragBy(page, handle('sw'), 40, 0) // inwards: narrower
  expect(await imageAttrs(page)).toMatchObject({ width: 250, height: 188 })
  await dragBy(page, handle('w'), -20, 0)
  expect(await imageAttrs(page)).toMatchObject({ width: 270, height: 203 })
  await dragBy(page, handle('e'), -30, 0)
  expect(await imageAttrs(page)).toMatchObject({ width: 240, height: 180 })
})

test('image: snaps to 100/75/50/25%, Alt drags freely', async ({ page }) => {
  const { handle, label } = await openWithImage(page, { width: 300, height: 225 })
  await dragBy(page, handle('e'), -95, 0) // 205: near 50%
  expect(await imageAttrs(page)).toMatchObject({ width: 200, height: 150 })
  await page.keyboard.down('Alt')
  await dragBy(page, handle('e'), 5, 0, false)
  await expect(label).toHaveText('205 × 154 · 51%')
  await page.mouse.up()
  await page.keyboard.up('Alt')
  expect(await imageAttrs(page)).toMatchObject({ width: 205, height: 154 })
})

test('image: stops at the natural width, Escape cancels, double-click restores', async ({
  page,
}) => {
  const { img, handle } = await openWithImage(page, { width: 200, height: 150 })
  await dragBy(page, handle('se'), 500, 0)
  expect(await imageAttrs(page)).toMatchObject({ width: 400, height: 300 })
  await dragBy(page, handle('se'), -150, 0, false)
  await expect.poll(() => shownWidth(img)).toBe(250)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect.poll(() => shownWidth(img)).toBe(400)
  expect(await imageAttrs(page)).toMatchObject({ width: 400, height: 300 })
  await dragBy(page, handle('se'), -280, 0)
  expect(await imageAttrs(page)).toMatchObject({ width: 120, height: 90 })
  await handle('se').dblclick()
  expect(await imageAttrs(page)).toMatchObject({ width: 400, height: 300 })
})

test('image: clicking a selected image keeps it selected, with its handles', async ({ page }) => {
  const { img, handle } = await openWithImage(page, { width: 200, height: 150 })
  for (let i = 0; i < 3; i++) {
    await img.click()
    await expect(handle('se')).toBeVisible()
  }
  await img.dblclick()
  await expect(handle('se')).toBeVisible()
})

test('image toolbar: above the selected image, sizes, keyboard, delete', async ({ page }) => {
  const { editor, img, handle } = await openWithImage(page, { width: 200, height: 150 })
  const bar = page.getByRole('toolbar', { name: 'Image options' })
  await expect(bar).toBeVisible()
  const barBox = await bar.boundingBox()
  const imgBox = await img.boundingBox()
  expect((barBox?.y ?? 0) + (barBox?.height ?? 0)).toBeLessThanOrEqual(imgBox?.y ?? 0)
  await expect(bar.getByRole('button', { name: '50%' })).toHaveAttribute('aria-pressed', 'true')

  await bar.getByRole('button', { name: '25%' }).click()
  expect(await imageAttrs(page)).toMatchObject({ width: 100, height: 75 })
  await expect(bar.getByRole('button', { name: '25%' })).toHaveAttribute('aria-pressed', 'true')
  await expect(editor).toBeFocused()

  // Hidden while a handle is dragged, back on release.
  await dragBy(page, handle('se'), 100, 0, false)
  await expect(bar).toBeHidden()
  await page.mouse.up()
  await expect(bar).toBeVisible()
  expect(await imageAttrs(page)).toMatchObject({ width: 200, height: 150 })

  // Keyboard: Alt+F10 moves in, arrows move, Escape goes back with the image selected.
  await page.keyboard.press('Alt+F10')
  await expect(bar.getByRole('button', { name: 'Edit image…' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(bar.getByRole('button', { name: 'Original size' })).toBeFocused()
  await page.keyboard.press('Enter')
  expect(await imageAttrs(page)).toMatchObject({ width: 400, height: 300 })
  await page.keyboard.press('Escape')
  await expect(editor).toBeFocused()
  await expect(bar).toBeHidden()

  await img.click()
  await bar.getByRole('button', { name: 'Delete image' }).click()
  expect((await json(page)).content.some((node) => node.type === 'image')).toBe(false)
  await expect(bar).toBeHidden()
  await expect(editor).toBeFocused()
})

test('image: sizes from the toolbar menu, by keyboard', async ({ page }) => {
  await openWithImage(page, {})
  const trigger = page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: /^Image options/ })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('menu', { name: /^Image options/ })
  // The menu moves focus to an item on the next frame; wait for it before the keys.
  await expect(menu.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('End') // 25%
  await page.keyboard.press('Enter')
  expect(await imageAttrs(page)).toMatchObject({ width: 100, height: 75 })
  await expect(trigger).toHaveAccessibleName('Image options: 25%')
  await trigger.click()
  await page.getByRole('menuitemradio', { name: 'Original size' }).click()
  expect(await imageAttrs(page)).toMatchObject({ width: 400, height: 300 })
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

test('highlight menu: keyboard only, the button shows the highlight', async ({ page }) => {
  await open(page, doc(paragraph('Some words to highlight.')))
  await selectText(page, 'words')
  const button = page.getByRole('button', { name: /^Highlight/ })
  await expect(button).toHaveAccessibleName('Highlight: No highlight')
  await button.focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('menu', { name: 'Highlight' })
  await expect(menu.getByRole('menuitemradio')).toHaveText([
    'No highlight',
    'Yellow',
    'Green',
    'Blue',
    'Pink',
  ])
  await expect(menu.locator(':focus')).toHaveText('No highlight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(menu).toBeHidden()
  await expect(page.locator('.ProseMirror mark[data-highlight="green"]')).toHaveText('words')
  await expect(button).toHaveAccessibleName('Highlight: Green')
  // The icon sits on the highlight at the selection.
  await expect(button.locator('svg')).toHaveCSS('background-color', 'rgb(187, 247, 208)')

  await button.click()
  await menu.getByRole('menuitemradio', { name: 'No highlight' }).click()
  await expect(page.locator('.ProseMirror mark')).toHaveCount(0)
  await expect(button).toHaveAccessibleName('Highlight: No highlight')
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
