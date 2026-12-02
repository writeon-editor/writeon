// @vitest-environment jsdom

import { act, render } from '@testing-library/react'
import { createEditor, type DocJSON, type Editor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import uz from '@writeon/ui/locales/uz'
import { TextSelection } from 'prosemirror-state'
import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { mountToolbar } from './index'
import { Toolbar as ReactToolbar } from './react'
import { Toolbar as VueToolbar } from './vue'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const editors: Editor[] = []
afterEach(() => {
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
  vi.useRealTimers()
})

const doc: DocJSON = {
  type: 'doc',
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hello world' }] }],
}

function setup() {
  const host = document.createElement('div')
  const element = document.createElement('div')
  document.body.append(host, element)
  const editor = createEditor({ extensions: basic(), content: doc, label: 'Text', element })
  editors.push(editor)
  return { editor, host }
}

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0))
const frames = (): Promise<void> => new Promise((r) => setTimeout(r, 50))

describe('mountToolbar', () => {
  it('renders an accessible toolbar with icons, groups and a text style menu', () => {
    const { editor, host } = setup()
    mountToolbar(host, editor, { messages: uz })
    const bar = host.querySelector('[role=toolbar]') as HTMLElement
    expect(bar.getAttribute('aria-label')).toBe('Formatlash')
    const labels = Array.from(bar.querySelectorAll('button')).map((b) =>
      b.getAttribute('aria-label'),
    )
    expect(labels).toContain('Qalin')
    expect(labels).toContain('Havola')
    expect(labels.some((l) => l?.startsWith('Matn turi'))).toBe(true)
    expect(labels.some((l) => l?.includes('sarlavha'))).toBe(false) // headings live in the menu
    expect(bar.querySelectorAll('svg[aria-hidden=true]').length).toBeGreaterThan(8)
    expect(bar.querySelectorAll('.writeon-separator').length).toBeGreaterThan(2)
    // One Tab stop.
    expect(bar.querySelectorAll('[tabindex="0"]').length).toBe(1)
    expect(host.querySelector('.writeon-select-label')?.textContent).toBe('Oddiy matn')
  })

  it('runs commands and reflects state', async () => {
    const { editor, host } = setup()
    mountToolbar(host, editor)
    editor.focus()
    const bold = host.querySelector('[aria-label="Bold"]') as HTMLButtonElement
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1, 6)))
    bold.click()
    await tick()
    expect(editor.getSnapshot().marks.has('bold')).toBe(true)
    expect(bold.getAttribute('aria-pressed')).toBe('true')
  })

  it('opens the text style menu and applies a heading', async () => {
    const { editor, host } = setup()
    mountToolbar(host, editor)
    const trigger = host.querySelector('.writeon-select') as HTMLButtonElement
    const menu = host.querySelector('[role=menu]') as HTMLElement
    expect(menu.hidden).toBe(true)
    trigger.click()
    await frames()
    expect(menu.hidden).toBe(false)
    const h2 = Array.from(menu.querySelectorAll('[role=menuitemradio]')).find((i) =>
      i.textContent?.includes('Heading 2'),
    ) as HTMLElement
    h2.click()
    await tick()
    expect(editor.getJSON().content[0]?.type).toBe('heading')
    expect(menu.hidden).toBe(true)
    expect(host.querySelector('.writeon-select-label')?.textContent).toBe('Heading 2')
  })

  it('shows the link form and a tooltip with the shortcut', async () => {
    vi.useFakeTimers()
    const { editor, host } = setup()
    mountToolbar(host, editor)
    const form = host.querySelector('.writeon-link-form') as HTMLFormElement
    expect(form.hidden).toBe(true)
    const bold = host.querySelector('[aria-label="Bold"]') as HTMLButtonElement
    bold.dispatchEvent(new Event('focus'))
    vi.advanceTimersByTime(600)
    const tip = host.querySelector('[role=tooltip]')
    expect(tip?.textContent).toMatch(/^Bold {2}(⌘B|Ctrl\+B)$/)
    expect(tip?.getAttribute('aria-hidden')).toBe('true')
    ;(host.querySelector('[aria-label="Link"]') as HTMLButtonElement).click()
    expect(form.hidden).toBe(false)
  })

  it('leaves out excluded buttons, the menu and the link when asked', () => {
    const { editor, host } = setup()
    mountToolbar(host, editor, { exclude: ['underline'], blockTypes: false, link: false })
    expect(host.querySelector('[aria-label="Underline"]')).toBeNull()
    expect(host.querySelector('[role=menu]')).toBeNull()
    expect(host.querySelector('.writeon-link-form')).toBeNull()
  })

  it('survives the editor being destroyed first, in the same tick', async () => {
    const { editor, host } = setup()
    const toolbar = mountToolbar(host, editor)
    editor.destroy()
    await frames() // an unhandled "destroyed" error would fail the test
    toolbar.destroy()
  })

  it('removes itself on destroy', () => {
    const { editor, host } = setup()
    mountToolbar(host, editor).destroy()
    expect(host.innerHTML).toBe('')
  })
})

describe('wrappers', () => {
  it('React <Toolbar> mounts and unmounts the kit toolbar', async () => {
    const { editor } = setup()
    const view = render(createElement(ReactToolbar, { editor, messages: uz }))
    await act(async () => {})
    expect(
      view.container.querySelector('.writeon-kit-host [role=toolbar]')?.getAttribute('aria-label'),
    ).toBe('Formatlash')
    view.unmount()
    expect(document.querySelector('.writeon-kit-toolbar')).toBeNull()
  })

  it('Vue <Toolbar> mounts and unmounts the kit toolbar', async () => {
    const { editor } = setup()
    const root = document.createElement('div')
    document.body.append(root)
    const app = createApp({ render: () => h(VueToolbar, { editor, messages: uz }) })
    app.mount(root)
    await nextTick()
    expect(root.querySelector('.writeon-kit-host [role=toolbar]')?.getAttribute('aria-label')).toBe(
      'Formatlash',
    )
    app.unmount()
    expect(root.querySelector('.writeon-kit-toolbar')).toBeNull()
  })
})
