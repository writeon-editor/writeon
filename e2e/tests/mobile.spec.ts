import { expect, test } from '@playwright/test'
import { json, open } from './helpers'

// Runs in the android and iphone projects only (see playwright.config.ts).
test('@mobile tap to edit, type, and the toolbar docks on touch screens', async ({ page }) => {
  const editor = await open(page)
  await editor.tap()
  await expect(editor).toBeFocused()
  await page.keyboard.type('Hello from a phone')
  expect((await json(page)).content[0]?.content?.[0]?.text).toBe('Hello from a phone')

  const toolbar = page.getByRole('toolbar', { name: 'Formatting' })
  const docked = page.locator('[data-docked]')
  await expect(docked).toHaveCount(1)
  // Docked to the bottom of the screen, above the keyboard.
  const box = await toolbar.boundingBox()
  const height = page.viewportSize()?.height ?? 0
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThan(height / 2)

  // Leaving the editor undocks it.
  await page.getByRole('button', { name: 'Outside button' }).tap()
  await expect(docked).toHaveCount(0)
})

test('@mobile toolbar buttons work by tap without losing the selection', async ({ page }) => {
  const editor = await open(page)
  await editor.tap()
  await page.keyboard.type('tap ')
  await page
    .getByRole('toolbar', { name: 'Formatting' })
    .getByRole('button', { name: 'Bold', exact: true })
    .tap()
  await page.keyboard.type('bold')
  await expect(editor).toBeFocused()
  const runs = (await json(page)).content[0]?.content ?? []
  expect(runs.find((run) => run.marks?.[0]?.type === 'bold')?.text).toBe('bold')
})
