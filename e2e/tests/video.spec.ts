import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { doc, json, open, paragraph, paste } from './helpers'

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
