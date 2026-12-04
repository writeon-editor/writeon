import { expect, test } from '@playwright/test'
import { doc, json, open, paragraph, paste, selectText } from './helpers'

test('font and colour show in the page and are stored as ids', async ({ page }) => {
  const editor = await open(page, doc(paragraph('mixed fonts here')))
  await selectText(page, 'fonts')
  await page.evaluate(() => {
    const { editor, commands } = window.writeon
    editor.run(commands.setFontFamily('serif'))
    editor.run(commands.setTextColor('brand'))
  })
  const span = editor.locator('span[data-font="serif"]')
  await expect(span).toHaveText('fonts')
  expect(await span.evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Georgia')
  const colored = editor.locator('span[data-color="brand"]')
  expect(await colored.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(192, 4, 20)')
  const runs = (await json(page)).content[0]?.content ?? []
  expect(runs[1]?.marks).toEqual([
    { type: 'fontFamily', attrs: { font: 'serif' } },
    { type: 'textColor', attrs: { color: 'brand' } },
  ])
})

test('Mod-Shift-e centres and Mod-Shift-l aligns left', async ({ page }) => {
  const editor = await open(page, doc(paragraph('centre me')))
  await editor.click()
  await page.keyboard.press('ControlOrMeta+Shift+e')
  const block = editor.locator('p').first()
  await expect(block).toHaveCSS('text-align', 'center')
  expect((await json(page)).content[0]?.attrs?.align).toBe('center')
  await page.keyboard.press('ControlOrMeta+Shift+l')
  expect((await json(page)).content[0]?.attrs?.align).toBe(null)
})

test('pasted styles keep known fonts, colours and alignment only', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  // The first and last pasted paragraphs merge into the one at the cursor
  // (ProseMirror's open slice), so the aligned one is in the middle.
  await paste(page, {
    'text/html':
      '<p>start</p><p style="text-align: right"><span style="font-family: Georgia, serif">known</span> ' +
      '<span style="font-family: Papyrus">unknown</span> <span style="color: #C00414">red</span> ' +
      '<span style="color: #00ff00">green</span></p><p>end</p>',
    'text/plain': 'start\nknown unknown red green\nend',
  })
  const middle = (await json(page)).content[1]
  expect(middle?.attrs?.align).toBe('right')
  const marked = (middle?.content ?? [])
    .filter((run) => run.marks)
    .map((run) => [run.text, run.marks?.[0]?.attrs])
  expect(marked).toEqual([
    ['known', { font: 'serif' }],
    ['red', { color: 'brand' }],
  ])
})

test('Mod-Shift-h highlights in the first colour as <mark>, and again removes it', async ({
  page,
}) => {
  const editor = await open(page, doc(paragraph('some marked words')))
  await selectText(page, 'marked')
  await page.keyboard.press('ControlOrMeta+Shift+h')
  const mark = editor.locator('mark[data-highlight="yellow"]')
  await expect(mark).toHaveText('marked')
  await expect(mark).toHaveCSS('background-color', 'rgb(254, 240, 138)')
  // Browsers draw <mark> text black, also in a dark theme.
  await expect(mark).toHaveCSS('color', 'rgb(0, 0, 0)')
  const runs = (await json(page)).content[0]?.content ?? []
  expect(runs[1]).toEqual({
    type: 'text',
    text: 'marked',
    marks: [{ type: 'highlight', attrs: { color: 'yellow' } }],
  })
  await page.keyboard.press('ControlOrMeta+Shift+h')
  await expect(editor.locator('mark')).toHaveCount(0)
})

test('pasted highlights: plain <mark> and known backgrounds only', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await paste(page, {
    'text/html':
      '<p><mark>plain</mark> <span style="background-color: #BFDBFE">blue</span> ' +
      '<span style="background-color: #00ff00">lime</span></p>',
    'text/plain': 'plain blue lime',
  })
  const marked = ((await json(page)).content[0]?.content ?? [])
    .filter((run) => run.marks)
    .map((run) => [run.text, run.marks?.[0]?.attrs])
  expect(marked).toEqual([
    ['plain', { color: 'yellow' }],
    ['blue', { color: 'blue' }],
  ])
})
