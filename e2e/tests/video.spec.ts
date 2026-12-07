import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { caretAtEnd, doc, json, open, paragraph, paste } from './helpers'

const ID = 'dQw4w9WgXcQ'
const video = (attrs: Record<string, unknown>) => ({
  type: 'video',
  attrs: { provider: 'youtube', id: ID, title: null, start: null, ...attrs },
})

// No requests to YouTube from the tests: the player is a stub page.
async function stubPlayers(page: Page): Promise<void> {
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="en"><title>Player</title><button>Play</button></html>',
    }),
  )
}

test.beforeEach(async ({ page }) => {
  await stubPlayers(page)
})

test('a pasted address becomes a video; Mod-z gives the address back', async ({ page }) => {
  const editor = await open(page, doc(paragraph('Before'), paragraph('')))
  await editor.locator('p').last().click()
  await paste(page, { 'text/plain': `https://youtu.be/${ID}?t=42` })
  const frame = editor.locator('.writeon-video iframe')
  await expect(frame).toHaveAttribute(
    'src',
    `https://www.youtube-nocookie.com/embed/${ID}?start=42`,
  )
  await expect(frame).toHaveAttribute('title', 'YouTube video')
  await expect(editor.locator('.writeon-video')).toHaveAttribute('data-title-missing', 'true')
  expect((await json(page)).content[1]).toEqual(video({ start: 42 }))

  await page.keyboard.press('ControlOrMeta+z')
  await expect(editor.locator('.writeon-video')).toHaveCount(0)
  const back = (await json(page)).content[1]
  expect(back?.type).toBe('paragraph')
  expect(back?.content).toEqual([{ type: 'text', text: `https://youtu.be/${ID}?t=42` }])
})

test('a click selects the video; only a selected player takes clicks', async ({ page }) => {
  const editor = await open(
    page,
    doc(paragraph('Before'), video({ title: 'Launch day' }), paragraph('After')),
  )
  const wrapper = editor.locator('.writeon-video')
  const frame = wrapper.locator('iframe')
  await expect(frame).toHaveCSS('pointer-events', 'none')
  await wrapper.click()
  await expect(wrapper).toHaveClass(/ProseMirror-selectednode/)
  await expect(frame).not.toHaveCSS('pointer-events', 'none')
  // Clicks now reach the player.
  await frame.contentFrame().getByRole('button', { name: 'Play' }).click()

  // Backspace deletes the selected video.
  await editor.locator('p').last().click()
  await expect(frame).toHaveCSS('pointer-events', 'none')
  await wrapper.click()
  await page.keyboard.press('Backspace')
  await expect(wrapper).toHaveCount(0)
  expect((await json(page)).content.map((block) => block.type)).toEqual(['paragraph', 'paragraph'])
})

test('pasted HTML keeps known players and drops other frames', async ({ page }) => {
  const editor = await open(page, doc(paragraph('')))
  await editor.locator('p').click()
  await paste(page, {
    'text/html':
      `<p>intro</p><iframe class="ql-video" src="https://www.youtube.com/embed/${ID}"></iframe>` +
      '<iframe src="https://evil.example/embed/x"></iframe><p>outro</p>',
    'text/plain': 'intro outro',
  })
  const types = (await json(page)).content.map((block) => block.type)
  expect(types.filter((type) => type === 'video')).toHaveLength(1)
  await expect(editor.locator('iframe')).toHaveCount(1)
  await expect(editor.locator('iframe')).toHaveAttribute(
    'src',
    `https://www.youtube-nocookie.com/embed/${ID}`,
  )
})

test('axe: a document with videos, one selected', async ({ page }) => {
  const editor = await open(page, doc(paragraph('Text'), video({ title: 'Launch day' }), video({})))
  await editor.locator('.writeon-video').first().click()
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
})

test('kit: the Video button opens a dialog that adds a video from a link', async ({ page }) => {
  await open(page, doc(paragraph('text')))
  await caretAtEnd(page)
  await page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Video', exact: true })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Video' })
  await expect(dialog).toBeVisible()
  const url = dialog.getByRole('textbox', { name: 'Video link' })
  await expect(url).toBeFocused()
  await expect(url).toHaveAccessibleDescription('A link from YouTube, Vimeo.')
  await url.fill('https://example.com/clip')
  await dialog.getByRole('button', { name: 'Insert' }).click()
  await expect(dialog.getByRole('alert')).toHaveText(
    'This link is not supported. Use a link from YouTube, Vimeo.',
  )
  await expect(url).toHaveAttribute('aria-invalid', 'true')
  await url.fill(`https://www.youtube.com/watch?v=${ID}&t=1m5s`)
  await dialog.getByRole('textbox', { name: 'Title' }).fill('Launch day')
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  expect((await json(page)).content[1]).toEqual(video({ title: 'Launch day', start: 65 }))
  await expect(page.locator('.writeon-video iframe')).toHaveAttribute('title', 'Launch day')
})

test('kit: / Video, Escape closes the dialog and keeps the editor', async ({ page }) => {
  const editor = await open(page, doc(paragraph('')))
  await editor.locator('p').click()
  await page.keyboard.type('/vid')
  await expect(page.getByRole('option', { name: 'Video' })).toBeVisible()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Video' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(editor).toBeFocused()
  // The typed "/vid" is gone.
  expect(JSON.stringify(await json(page))).not.toContain('/vid')
})

test('kit: the video toolbar edits and deletes, also from the keyboard', async ({ page }) => {
  const editor = await open(
    page,
    doc(paragraph('Before'), video({ title: 'Old', start: 30 }), paragraph('After')),
  )
  const wrapper = editor.locator('.writeon-video')
  await wrapper.click()
  const bar = page.getByRole('toolbar', { name: 'Video options' })
  await expect(bar).toBeVisible()
  // Above the video, or below it when there is no room above: never over the player.
  const barBox = await bar.boundingBox()
  const videoBox = await wrapper.boundingBox()
  if (!barBox || !videoBox) throw new Error('not laid out')
  expect(barBox.y + barBox.height <= videoBox.y || barBox.y >= videoBox.y + videoBox.height).toBe(
    true,
  )

  await page.keyboard.press('Alt+F10')
  await expect(bar.getByRole('button', { name: 'Edit video…' })).toBeFocused()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Edit video' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('textbox', { name: 'Video link' })).toHaveValue(
    `https://www.youtube.com/watch?v=${ID}&t=30s`,
  )
  const title = dialog.getByRole('textbox', { name: 'Title' })
  await expect(title).toBeFocused()
  await title.fill('New')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  expect((await json(page)).content[1]).toEqual(video({ title: 'New', start: 30 }))

  // Still selected after saving (a click now would go to the player), with its toolbar.
  await expect(wrapper).toHaveClass(/ProseMirror-selectednode/)
  await expect(bar).toBeVisible()
  await bar.getByRole('button', { name: 'Delete video' }).click()
  await expect(wrapper).toHaveCount(0)
  await expect(bar).toBeHidden()
  await expect(editor).toBeFocused()
})

test('axe: the video dialog open', async ({ page }) => {
  await open(page, doc(paragraph('text')))
  await caretAtEnd(page)
  await page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Video', exact: true })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Video' })
  await dialog.getByRole('textbox', { name: 'Video link' }).fill('nope')
  await dialog.getByRole('button', { name: 'Insert' }).click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
})
