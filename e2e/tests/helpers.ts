import { expect, type Locator, type Page } from '@playwright/test'
import type { DocJSON } from '@writeon/core'

/** Open the fixture, optionally with a document, and wait for the kit. */
export async function open(page: Page, doc?: DocJSON): Promise<Locator> {
  const query = doc ? `?doc=${encodeURIComponent(JSON.stringify(doc))}` : ''
  await page.goto(`/${query}`)
  await page.waitForFunction(() => window.writeon !== undefined)
  await page.evaluate(() => window.writeon.ready)
  const editor = page.getByRole('textbox', { name: 'Fixture text' })
  await expect(editor).toBeVisible()
  return editor
}

/** The stored document, as the app would save it. */
export function json(page: Page): Promise<DocJSON> {
  return page.evaluate(() => window.writeon.editor.getJSON())
}

/** Text of each top-level block, with its type: ['heading:Title', …]. */
export async function blocks(page: Page): Promise<string[]> {
  const doc = await json(page)
  const text = (node: { text?: string; content?: unknown[] }): string =>
    node.text ?? (node.content ?? []).map((child) => text(child as never)).join('')
  return doc.content.map((node) => `${node.type}:${text(node as never)}`)
}

export const doc = (...content: unknown[]): DocJSON =>
  ({ type: 'doc', schemaVersion: 1, content }) as DocJSON

export const paragraph = (text: string) => ({
  type: 'paragraph',
  content: text ? [{ type: 'text', text }] : [],
})

/** Put the caret at the end of the document (and focus the editor). */
export async function caretAtEnd(page: Page): Promise<void> {
  await page.evaluate(() => {
    const { editor } = window.writeon
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    const { state } = view
    const Selection = state.selection.constructor as unknown as {
      atEnd(doc: typeof state.doc): typeof state.selection
    }
    view.dispatch(state.tr.setSelection(Selection.atEnd(state.doc)))
    editor.focus()
  })
}

/** Select the text `text` inside the editor (first match). */
export async function selectText(page: Page, text: string): Promise<void> {
  await page.evaluate((needle) => {
    const view = window.writeon.editor.pm.view
    if (!view) throw new Error('not mounted')
    let from = -1
    view.state.doc.descendants((node, pos) => {
      if (from >= 0 || !node.isText) return from < 0
      const index = node.text?.indexOf(needle) ?? -1
      if (index >= 0) from = pos + index
      return false
    })
    if (from < 0) throw new Error(`no "${needle}" in the document`)
    const { state } = view
    const TextSelection = state.selection.constructor as unknown as {
      create(doc: typeof state.doc, from: number, to: number): typeof state.selection
    }
    view.focus()
    view.dispatch(
      state.tr.setSelection(TextSelection.create(state.doc, from, from + needle.length)),
    )
  }, text)
}

/** Dispatch a paste with the given clipboard data on the editor. */
export async function paste(page: Page, data: Record<string, string>): Promise<void> {
  await page.evaluate((items) => {
    const target = window.writeon.editor.pm.view?.dom
    if (!target) throw new Error('not mounted')
    const transfer = new DataTransfer()
    for (const [type, value] of Object.entries(items)) transfer.setData(type, value)
    const event = new ClipboardEvent('paste', {
      clipboardData: transfer,
      bubbles: true,
      cancelable: true,
    })
    if (event.clipboardData?.types.length) {
      target.dispatchEvent(event)
      return
    }
    // Firefox leaves clipboardData of synthetic events empty: use ProseMirror's own
    // paste path, which runs the same paste handlers and transforms.
    const view = window.writeon.editor.pm.view as unknown as {
      pasteHTML(html: string): boolean
      pasteText(text: string): boolean
    }
    if (items['text/html']) view.pasteHTML(items['text/html'])
    else view.pasteText(items['text/plain'] ?? '')
  }, data)
}
