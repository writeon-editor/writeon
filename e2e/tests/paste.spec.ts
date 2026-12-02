import { expect, test } from '@playwright/test'
import { json, open, paste } from './helpers'

test('pasted HTML keeps the formatting the schema allows', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await paste(page, {
    'text/html':
      '<h2>Title</h2><p>Some <strong>bold</strong> and <a href="https://example.com">a link</a></p>',
    'text/plain': 'Title\nSome bold and a link',
  })
  const content = (await json(page)).content
  expect(content[0]).toMatchObject({ type: 'heading', attrs: { level: 2 } })
  const marks = content[1]?.content?.flatMap((node) => node.marks ?? []).map((m) => m.type)
  expect(marks).toEqual(['bold', 'link'])
})

test('pasted scripts, handlers and javascript: links are dropped', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  let alerted = false
  page.on('dialog', async (dialog) => {
    alerted = true
    await dialog.dismiss()
  })
  await paste(page, {
    'text/html':
      '<p>safe<script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">bad</a></p>',
    'text/plain': 'safe bad',
  })
  const text = JSON.stringify(await json(page))
  expect(text).not.toMatch(/script|onerror|javascript:/)
  await expect(editor.locator('script')).toHaveCount(0)
  expect(alerted).toBe(false)
})

test('pasted Word HTML is cleaned', async ({ page }) => {
  const editor = await open(page)
  await editor.click()
  await paste(page, {
    'text/html':
      '<html xmlns:o="urn:schemas-microsoft-com:office:office"><body><p class=MsoNormal><b>Word</b> text<o:p></o:p></p></body></html>',
    'text/plain': 'Word text',
  })
  const [first] = (await json(page)).content
  expect(first?.type).toBe('paragraph')
  expect(first?.content?.[0]).toMatchObject({ text: 'Word', marks: [{ type: 'bold' }] })
})

test('pasted plain-text Markdown becomes formatting', async ({ page, browserName }) => {
  test.skip(
    browserName === 'firefox',
    'Firefox cannot fake clipboard data; the parser itself is covered by unit tests',
  )
  const editor = await open(page)
  await editor.click()
  // The Markdown parser loads on first focus; until then a paste is plain text.
  await page.evaluate(() => window.writeon.markdownReady())
  await paste(page, { 'text/plain': '# Heading\n\n- one\n- two\n\nSome **bold** text' })
  await expect
    .poll(async () => (await json(page)).content.map((node) => node.type))
    .toEqual(['heading', 'bulletList', 'paragraph'])
})
