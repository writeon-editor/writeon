import { expect, test } from '@playwright/test'
import { blocks, caretAtEnd, doc, json, open, paragraph } from './helpers'

test('typing and Enter make paragraphs', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('First line')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Second line')
  expect(await blocks(page)).toEqual(['paragraph:First line', 'paragraph:Second line'])
})

test('Mod-b and Mod-i toggle marks while typing', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.press('ControlOrMeta+b')
  await page.keyboard.type('bold')
  await page.keyboard.press('ControlOrMeta+b')
  await page.keyboard.type(' plain ')
  await page.keyboard.press('ControlOrMeta+i')
  await page.keyboard.type('italic')
  // Browsers rewrite a trailing space together with the next character,
  // so which run the space ends up in is not checked.
  const runs = (await json(page)).content[0]?.content ?? []
  expect(runs.map((run) => run.text).join('')).toBe('bold plain italic')
  const marked = (type: string) =>
    runs
      .filter((run) => run.marks?.some((mark) => mark.type === type))
      .map((run) => run.text?.trim())
  expect(marked('bold')).toEqual(['bold'])
  expect(marked('italic')).toEqual(['italic'])
})

test('undo and redo', async ({ page }) => {
  const editor = await open(page, doc(paragraph('Start')))
  await editor.click()
  await caretAtEnd(page)
  await page.keyboard.type(' more')
  await expect(editor).toHaveText('Start more')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(editor).toHaveText('Start')
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(editor).toHaveText('Start more')
})

test('Markdown shortcuts at the start of a line', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('## Title')
  await page.keyboard.press('Enter')
  await page.keyboard.type('- item')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.type('> quote')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.type('**strong** text')
  const content = (await json(page)).content
  expect(content.map((node) => node.type)).toEqual([
    'heading',
    'bulletList',
    'blockquote',
    'paragraph',
  ])
  expect(content[0]?.attrs).toMatchObject({ level: 2 })
  expect(content[3]?.content?.[0]).toEqual({
    type: 'text',
    text: 'strong',
    marks: [{ type: 'bold' }],
  })
})

test('Tab and Shift-Tab nest and lift list items', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('- one')
  await page.keyboard.press('Enter')
  await page.keyboard.type('two')
  await page.keyboard.press('Tab')
  let list = (await json(page)).content[0]
  expect(list?.content).toHaveLength(1)
  expect(list?.content?.[0]?.content?.[1]?.type).toBe('bulletList')
  await page.keyboard.press('Shift+Tab')
  list = (await json(page)).content[0]
  expect(list?.content).toHaveLength(2)
})

test('Shift-Enter inserts a line break inside the paragraph', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('a')
  await page.keyboard.press('Shift+Enter')
  await page.keyboard.type('b')
  const [first] = (await json(page)).content
  expect(first?.content?.map((node) => node.type)).toEqual(['text', 'hardBreak', 'text'])
})
