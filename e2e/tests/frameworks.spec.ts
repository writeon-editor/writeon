import { expect, test } from '@playwright/test'

// The examples in examples/svelte and examples/angular: the core, the kit
// toolbar and the framework's own reactivity (a Svelte rune, an Angular signal)
// reading editor.subscribe()/getSnapshot().
const examples = [
  { name: 'Svelte', url: 'http://localhost:5184/' },
  { name: 'Angular', url: 'http://localhost:5185/' },
]

for (const { name, url } of examples) {
  test(`${name} example: typing, the kit toolbar and reactive state`, async ({ page }) => {
    await page.goto(url)
    const editor = page.getByRole('textbox', { name: `${name} example` })
    const status = page.getByTestId('status')
    await expect(status).toHaveText('Block: paragraph · Bold: off · Undo: no')

    await editor.click()
    await page.keyboard.type('Hello ')
    await expect(status).toContainText('Undo: yes')

    const bold = page
      .getByRole('toolbar', { name: 'Formatting' })
      .getByRole('button', { name: 'Bold', exact: true })
    await bold.click()
    await expect(bold).toHaveAttribute('aria-pressed', 'true')
    await expect(status).toContainText('Bold: on')

    await editor.pressSequentially('world')
    await expect(editor.locator('strong')).toHaveText('world')
  })
}
