import { expect, test } from '@playwright/test'
import { json, open } from './helpers'

// Input method composition (Chinese, Japanese, Korean, phone keyboards with
// suggestions). Chromium's DevTools protocol can drive a real composition.
test('IME composition commits text once, in one undo step', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'composition is driven through Chromium DevTools')
  const editor = await open(page)
  await editor.click()
  await page.keyboard.type('Say ')
  // Edits closer than 500 ms share an undo step; start a new one.
  await page.waitForTimeout(700)
  const cdp = await page.context().newCDPSession(page)
  for (const text of ['n', 'ni', 'nih', 'niha', 'nihao']) {
    await cdp.send('Input.imeSetComposition', {
      text,
      selectionStart: text.length,
      selectionEnd: text.length,
    })
  }
  await cdp.send('Input.insertText', { text: '你好' })
  await expect(editor).toHaveText('Say 你好')
  expect((await json(page)).content[0]?.content?.[0]?.text).toBe('Say 你好')

  // Keys during composition must not trigger the slash menu or shortcuts.
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await page.keyboard.press('ControlOrMeta+z')
  await expect(editor).toHaveText('Say ')
})
