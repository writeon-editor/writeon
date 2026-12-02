import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

// <writeon-editor>: the textarea fallback, the form, and what must never be lost.

/** Open the element page with `html` in #app, then define the element. */
async function mount(page: Page, html: string): Promise<void> {
  await page.goto('/element.html')
  await page.evaluate(async (markup) => {
    const app = document.querySelector('#app') as HTMLElement
    app.innerHTML = markup
    await window.loadElement()
  }, html)
}

/** What the form would submit for `name`. */
const submitted = (page: Page, name = 'body') =>
  page.evaluate((field) => {
    const form = document.querySelector('form') as HTMLFormElement
    return new FormData(form).get(field)
  }, name)

const form = (inner: string) => `<form>${inner}<button type="submit">Save</button></form>`

const ORIGINAL = '<p class="legacy">Hello <b>old</b> world</p><div data-x="1">kept as is</div>'
const escaped = (html: string) =>
  html.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

test('upgrades the textarea: same name, content shown, textarea hidden', async ({ page }) => {
  await mount(
    page,
    form(`<writeon-editor label="Article text">
      <textarea name="body">${escaped(ORIGINAL)}</textarea>
    </writeon-editor>`),
  )
  const editor = page.getByRole('textbox', { name: 'Article text' })
  await expect(editor).toContainText('Hello old world')
  await expect(editor.locator('strong')).toHaveText('old')
  await expect(page.locator('writeon-editor textarea')).toBeHidden()
  // One field: the hidden textarea is out of the form.
  expect(
    await page.evaluate(() =>
      new FormData(document.querySelector('form') as HTMLFormElement).getAll('body'),
    ),
  ).toEqual([ORIGINAL])
  await expect(page.getByRole('toolbar', { name: 'Formatting' })).toBeVisible()
})

test('submits the original value until the text changes, then the new HTML', async ({ page }) => {
  await mount(
    page,
    form(`<writeon-editor label="Article text">
      <textarea name="body">${escaped(ORIGINAL)}</textarea>
    </writeon-editor>`),
  )
  // Untouched: byte for byte what the server sent, even what the schema would drop.
  expect(await submitted(page)).toBe(ORIGINAL)

  const editor = page.getByRole('textbox', { name: 'Article text' })
  await editor.click()
  await page.keyboard.press('End')
  await page.keyboard.type('!')
  await expect.poll(() => submitted(page)).toContain('!')
  const value = await submitted(page)
  expect(value).toContain('<strong>old</strong>')
  expect(value).not.toContain('legacy')
})

test('format="json" submits the document as JSON', async ({ page }) => {
  const doc = {
    type: 'doc',
    schemaVersion: 1,
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'json' }] }],
  }
  await mount(
    page,
    form(`<writeon-editor label="Text" format="json">
      <textarea name="body">${escaped(JSON.stringify(doc))}</textarea>
    </writeon-editor>`),
  )
  await expect(page.getByRole('textbox', { name: 'Text' })).toHaveText('json')
  await page.getByRole('textbox', { name: 'Text' }).click()
  await page.keyboard.press('End')
  await page.keyboard.type('!')
  await expect
    .poll(async () => JSON.parse(String(await submitted(page))).content[0].content[0].text)
    .toBe('json!')
})

test('without JavaScript the textarea is the field', async ({ page }) => {
  await page.setContent(
    form(`<writeon-editor label="Text">
      <textarea name="body">${escaped(ORIGINAL)}</textarea>
    </writeon-editor>`),
  )
  expect(await submitted(page)).toBe(ORIGINAL)
  await expect(page.locator('writeon-editor textarea')).toBeVisible()
})

test('stored HTML never runs while the page loads or the editor reads it', async ({ page }) => {
  const evil = '<img src="x" onerror="window.pwned = 1"><p onclick="window.pwned = 2">text</p>'
  await mount(
    page,
    form(
      `<writeon-editor label="Text"><textarea name="body">${escaped(evil)}</textarea></writeon-editor>`,
    ),
  )
  await expect(page.getByRole('textbox', { name: 'Text' })).toContainText('text')
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => (window as { pwned?: number }).pwned)).toBeUndefined()
  await expect(page.locator('writeon-editor [onerror], writeon-editor [onclick]')).toHaveCount(0)
})

test('required: invalid while empty, with a message in the editor language', async ({ page }) => {
  await mount(
    page,
    form(
      `<writeon-editor label="Matn" locale="uz"><textarea name="body" required></textarea></writeon-editor>`,
    ),
  )
  const host = page.locator('writeon-editor')
  expect(await host.evaluate((el: HTMLFormElement) => el.checkValidity())).toBe(false)
  expect(await host.evaluate((el: HTMLFormElement) => el.validationMessage)).toBe(
    "Iltimos, bu maydonni to'ldiring.",
  )
  // Submitting is blocked and focus goes to the editor.
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('textbox', { name: 'Matn' })).toBeFocused()

  await page.keyboard.type('salom')
  await expect.poll(() => host.evaluate((el: HTMLFormElement) => el.checkValidity())).toBe(true)
})

test('form reset brings back the original text and value', async ({ page }) => {
  await mount(
    page,
    form(
      `<writeon-editor label="Text"><textarea name="body">${escaped(ORIGINAL)}</textarea></writeon-editor>`,
    ),
  )
  const editor = page.getByRole('textbox', { name: 'Text' })
  await editor.click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('replaced')
  await expect(editor).toHaveText('replaced')
  await page.evaluate(() => (document.querySelector('form') as HTMLFormElement).reset())
  await expect(editor).toContainText('Hello old world')
  expect(await submitted(page)).toBe(ORIGINAL)
})

test('a disabled fieldset makes it read-only and leaves it out of the form', async ({ page }) => {
  await mount(
    page,
    form(`<fieldset disabled><writeon-editor label="Text">
      <textarea name="body">&lt;p&gt;x&lt;/p&gt;</textarea>
    </writeon-editor></fieldset>`),
  )
  await expect(page.getByRole('textbox', { name: 'Text' })).toHaveAttribute(
    'contenteditable',
    'false',
  )
  expect(await submitted(page)).toBeNull()
})

test('disabled, readOnly and required properties work like a textarea', async ({ page }) => {
  await mount(
    page,
    form(`<label for="body">Body</label>
    <writeon-editor><textarea id="body" name="body">&lt;p&gt;x&lt;/p&gt;</textarea></writeon-editor>`),
  )
  const editor = page.getByRole('textbox', { name: 'Body' })
  type Field = HTMLElement & {
    disabled: boolean
    readOnly: boolean
    required: boolean
    labels: NodeList
  }
  const set = (prop: 'disabled' | 'readOnly' | 'required', value: boolean) =>
    page.evaluate(
      ([p, v]) => {
        ;(document.querySelector('writeon-editor') as unknown as Record<string, unknown>)[
          p as string
        ] = v
      },
      [prop, value] as const,
    )
  const read = () =>
    page.evaluate(() => {
      const field = document.querySelector('writeon-editor') as Field
      return {
        disabled: field.disabled,
        readOnly: field.readOnly,
        required: field.required,
        labels: [...field.labels].map((label) => (label as HTMLElement).textContent),
        attrs: ['disabled', 'readonly', 'required'].filter((a) => field.hasAttribute(a)),
      }
    })

  expect(await read()).toEqual({
    disabled: false,
    readOnly: false,
    required: false,
    labels: ['Body'],
    attrs: [],
  })

  await set('readOnly', true)
  await expect(editor).toHaveAttribute('contenteditable', 'false')
  expect(await submitted(page)).toBe('<p>x</p>')
  await set('readOnly', false)
  await expect(editor).toHaveAttribute('contenteditable', 'true')

  await set('disabled', true)
  expect((await read()).attrs).toEqual(['disabled'])
  await expect(editor).toHaveAttribute('contenteditable', 'false')
  expect(await submitted(page)).toBeNull()
  await set('disabled', false)
  await expect(editor).toHaveAttribute('contenteditable', 'true')
  expect(await submitted(page)).toBe('<p>x</p>')

  await set('required', true)
  expect((await read()).required).toBe(true)
  await editor.click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('Backspace')
  expect(
    await page.evaluate(() =>
      (
        document.querySelector('writeon-editor') as Field & {
          checkValidity(): boolean
        }
      ).checkValidity(),
    ),
  ).toBe(false)
})

test('<label for> names the editor and focuses it', async ({ page }) => {
  await mount(
    page,
    form(`<label for="body">Post body</label>
    <writeon-editor><textarea id="body" name="body"></textarea></writeon-editor>`),
  )
  const editor = page.getByRole('textbox', { name: 'Post body' })
  await expect(editor).toBeVisible()
  await page.getByText('Post body').click()
  await expect(editor).toBeFocused()
})

test('without a name for screen readers it stays a textarea and reports why', async ({ page }) => {
  await page.goto('/element.html')
  const error = await page.evaluate(async (markup) => {
    const app = document.querySelector('#app') as HTMLElement
    const seen = new Promise<string>((resolve) =>
      app.addEventListener('writeon-error', (event) =>
        resolve(String((event as CustomEvent<{ error: Error }>).detail.error.message)),
      ),
    )
    const originalError = console.error
    console.error = () => {}
    app.innerHTML = markup
    await window.loadElement()
    const message = await seen
    console.error = originalError
    return message
  }, form(
    `<writeon-editor><textarea name="body">&lt;p&gt;keep&lt;/p&gt;</textarea></writeon-editor>`,
  ))
  expect(error).toContain('accessible name')
  expect(await submitted(page)).toBe('<p>keep</p>')
  await expect(page.locator('writeon-editor textarea')).toBeVisible()
})

test('a value attribute is not read, and says where the value goes', async ({ page }) => {
  const warnings: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text())
  })
  await mount(
    page,
    form(
      `<writeon-editor label="Text" value="&lt;p&gt;lost&lt;/p&gt;"><textarea name="body">&lt;p&gt;kept&lt;/p&gt;</textarea></writeon-editor>`,
    ),
  )
  await expect(page.locator('writeon-editor .ProseMirror')).toHaveText('kept')
  expect(warnings).toEqual([expect.stringContaining('ignores the value attribute')])
  expect(warnings[0]).toContain('<textarea>')
})

test('an unreadable JSON value keeps the textarea', async ({ page }) => {
  await mount(
    page,
    form(
      `<writeon-editor label="Text" format="json"><textarea name="body">not json</textarea></writeon-editor>`,
    ),
  )
  await expect(page.locator('writeon-editor textarea')).toBeVisible()
  expect(await submitted(page)).toBe('not json')
})

test('moving the element keeps the editor and its undo history', async ({ page }) => {
  await mount(
    page,
    form(`<div id="a"><writeon-editor label="Text">
      <textarea name="body">&lt;p&gt;start&lt;/p&gt;</textarea>
    </writeon-editor></div><div id="b"></div>`),
  )
  const editor = page.getByRole('textbox', { name: 'Text' })
  await editor.click()
  await page.keyboard.press('End')
  // One key is one undo step. Typing more can be split into several steps
  // (ProseMirror groups edits by time), which made one Undo flaky under load.
  await page.keyboard.type('!')
  await expect(editor).toHaveText('start!')
  const same = await page.evaluate(async () => {
    const host = document.querySelector('writeon-editor') as HTMLElement & { editor: unknown }
    const before = host.editor
    document.querySelector('#b')?.append(host)
    await new Promise((resolve) => setTimeout(resolve, 50))
    return host.editor === before
  })
  expect(same).toBe(true)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(editor).toHaveText('start')
})

test('fires input on every change and change when leaving after one', async ({ page }) => {
  await mount(
    page,
    form(`<writeon-editor label="Text"><textarea name="body"></textarea></writeon-editor>
    <button type="button" id="other">Other</button>`),
  )
  await page.evaluate(() => {
    const host = document.querySelector('writeon-editor') as HTMLElement
    const log: string[] = []
    ;(window as unknown as { events: string[] }).events = log
    host.addEventListener('input', () => log.push('input'))
    host.addEventListener('change', () => log.push('change'))
  })
  await page.getByRole('textbox', { name: 'Text' }).click()
  await page.keyboard.type('ab')
  await page.locator('#other').focus()
  const events = await page.evaluate(() => (window as unknown as { events: string[] }).events)
  expect(events.filter((e) => e === 'input').length).toBeGreaterThanOrEqual(2)
  expect(events.filter((e) => e === 'change')).toEqual(['change'])
  expect(events.at(-1)).toBe('change')
})

test('several editors on one page have unique ids', async ({ page }) => {
  await mount(
    page,
    form(`<writeon-editor label="One"><textarea name="a"></textarea></writeon-editor>
    <writeon-editor label="Two" advanced><textarea name="b"></textarea></writeon-editor>`),
  )
  await expect(page.getByRole('textbox', { name: 'Two' })).toBeVisible()
  await page.getByRole('button', { name: 'Insert table' }).waitFor()
  const duplicates = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id)
    return ids.filter((id, i) => ids.indexOf(id) !== i)
  })
  expect(duplicates).toEqual([])
})

test('works under a CSP without inline style attributes', async ({ page }) => {
  await page.goto('/csp.html')
  const editor = page.getByRole('textbox', { name: 'CSP text' })
  await expect(editor).toContainText('hello world')
  await page.getByRole('button', { name: 'Insert table' }).waitFor()
  // Tooltip, text style menu, link form, slash menu, bubble menu.
  await page.getByRole('button', { name: 'Bold', exact: true }).hover()
  await editor.click()
  await page.getByRole('button', { name: /Text style/ }).click()
  await page.keyboard.press('Escape')
  await editor.click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('/')
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await editor.dblclick()
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => window.violations)).toEqual([])
})

test('no axe violations, named by <label for> or by label=', async ({ page }) => {
  await mount(
    page,
    form(`<label for="body">Post body</label>
    <writeon-editor required><textarea id="body" name="body">&lt;p&gt;x&lt;/p&gt;</textarea></writeon-editor>
    <writeon-editor label="Summary" advanced><textarea name="summary"></textarea></writeon-editor>`),
  )
  await page.getByRole('button', { name: 'Insert table' }).waitFor()
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
  ).toEqual([])
})

test('a copy of the page (Turbo cache, back button) starts with the edited text', async ({
  page,
}) => {
  await mount(
    page,
    form(`<div id="live"><writeon-editor label="Text">
      <textarea name="body">&lt;p&gt;start&lt;/p&gt;</textarea>
    </writeon-editor></div>`),
  )
  const editor = page.getByRole('textbox', { name: 'Text' })
  await editor.click()
  await page.keyboard.press('End')
  await page.keyboard.type(' edited')
  await expect(editor).toHaveText('start edited')
  // What Turbo does: keep the HTML of the page, put it back later.
  await page.evaluate(async () => {
    const live = document.querySelector('#live') as HTMLElement
    const snapshot = live.innerHTML
    live.innerHTML = ''
    await new Promise((resolve) => setTimeout(resolve, 20))
    live.innerHTML = snapshot
  })
  await expect(page.getByRole('textbox', { name: 'Text' })).toHaveText('start edited')
  await expect(page.locator('writeon-editor .writeon-root')).toHaveCount(1)
  expect(await submitted(page)).toBe('<p>start edited</p>')
})

test('the CDN file works on a page without a build step', async ({ page }) => {
  // The built files, served as if from a CDN (CI builds the packages first).
  const dist = new URL('../../packages/element/dist/', import.meta.url)
  await page.route('https://cdn.example/**', (route) => {
    const file = new URL(route.request().url()).pathname.slice(1)
    route.fulfill({
      body: readFileSync(new URL(file, dist)),
      contentType: file.endsWith('.css') ? 'text/css' : 'text/javascript',
    })
  })
  await page.goto('/element.html')
  await page.setContent(`<!doctype html>
    <link rel="stylesheet" href="https://cdn.example/style.css">
    <script type="module" src="https://cdn.example/cdn/writeon-editor.js"></script>
    ${form(`<writeon-editor label="Text" advanced><textarea name="body">&lt;p&gt;cdn&lt;/p&gt;</textarea></writeon-editor>`)}`)
  const editor = page.getByRole('textbox', { name: 'Text' })
  await expect(editor).toHaveText('cdn')
  await page.getByRole('button', { name: 'Insert table' }).waitFor()
  await editor.click()
  await page.keyboard.press('End')
  await page.keyboard.type('!')
  await expect.poll(() => submitted(page)).toBe('<p>cdn!</p>')
})
