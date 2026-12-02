// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { basic } from '@writeon/core/presets'
import { basicBlockTypeItems, basicToolbarItems } from '@writeon/ui'
import { createElement } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  EditorContent,
  toReactProps,
  type UseMenuResult,
  type UseToolbarResult,
  useEditor,
  useLinkPopover,
  useMenu,
  useToolbar,
} from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const extensions = basic()
const items = basicToolbarItems({ exclude: ['undo', 'redo'] })
afterEach(cleanup)
let seen: UseToolbarResult | undefined

function App() {
  const editor = useEditor({
    extensions,
    label: 'Text',
    content: {
      type: 'doc',
      schemaVersion: 1,
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hello' }] }],
    },
  })
  const toolbar = useToolbar(editor, { items })
  seen = toolbar
  const link = useLinkPopover(editor, { shortcut: false })
  return createElement(
    'div',
    null,
    createElement(
      'div',
      { ...toolbar.getRootProps(), 'data-testid': 'toolbar' },
      ...toolbar.items.map((item) =>
        createElement('button', { key: item.id, ...toolbar.getItemProps(item.id) }, item.id),
      ),
      createElement(
        'button',
        { ...toolbar.getCustomItemProps('link', link.getTriggerProps()), 'data-testid': 'link' },
        'link',
      ),
    ),
    link.open &&
      createElement(
        'form',
        link.getFormProps(),
        createElement('input', { ...link.getInputProps(), 'data-testid': 'href' }),
      ),
    createElement(EditorContent, { editor }),
  )
}

describe('React UI hooks', () => {
  it('converts neutral props to React props', () => {
    const props = toReactProps({
      attrs: { tabindex: 0, inputmode: 'url', 'aria-label': 'x', hidden: undefined },
      on: { keydown: () => {}, input: () => {} },
    })
    expect(Object.keys(props).sort()).toEqual([
      'aria-label',
      'inputMode',
      'onChange',
      'onKeyDown',
      'tabIndex',
    ])
  })

  it('renders an accessible toolbar and a working link form', async () => {
    const { getByTestId, getByText } = render(createElement(App))
    expect(getByTestId('toolbar').getAttribute('role')).toBe('toolbar')
    const tabStops = [...getByTestId('toolbar').querySelectorAll('button')].filter(
      (b) => b.tabIndex === 0,
    )
    expect(tabStops).toHaveLength(1)
    expect(getByText('bold').getAttribute('aria-pressed')).toBe('false')
    // The state is spread into the result, like the other hooks.
    expect(seen?.active.bold).toBe(false)
    expect(seen?.enabled.bold).toBe(true)
    expect(seen).not.toHaveProperty('state')

    await act(async () => {
      fireEvent.click(getByTestId('link'))
    })
    const input = getByTestId('href') as HTMLInputElement
    expect(input.value).toBe('https://')
    await act(async () => {
      fireEvent.change(input, { target: { value: 'https://example.com' } })
    })
    expect((getByTestId('href') as HTMLInputElement).value).toBe('https://example.com')
  })
})

describe('useMenu', () => {
  it('passes openMenu and close options to the controller', async () => {
    let menu: UseMenuResult | undefined
    function Menu() {
      const editor = useEditor({ extensions, label: 'Text' })
      const result = useMenu(editor, { items: basicBlockTypeItems(), label: 'Text style' })
      menu = result
      return createElement(
        'div',
        null,
        createElement('button', { ...result.getTriggerProps(), 'data-testid': 'trigger' }),
        createElement(
          'div',
          result.getMenuProps(),
          ...result.items.map((item) =>
            createElement('div', { key: item.id, ...result.getItemProps(item.id) }, item.label),
          ),
        ),
        createElement(EditorContent, { editor }),
      )
    }
    const { getByTestId } = render(createElement(Menu))
    const trigger = getByTestId('trigger')

    await act(async () => menu?.openMenu('last'))
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(document.activeElement?.textContent).toBe(menu?.items[menu.items.length - 1]?.label)

    await act(async () => menu?.close({ focus: 'none' }))
    expect(document.activeElement).not.toBe(trigger)

    // Closing before the item got focus must not let that focus land later.
    await act(async () => menu?.openMenu())
    await act(async () => menu?.close())
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(document.activeElement).toBe(trigger)
  })
})

describe('mergeProps', () => {
  it('chains handlers and lets later props win', async () => {
    const { mergeProps } = await import('./index')
    const calls: string[] = []
    const merged = mergeProps(
      { title: 'a', onFocus: () => calls.push('one') },
      { title: 'b', onFocus: () => calls.push('two'), onBlur: () => calls.push('blur') },
    )
    expect(merged.title).toBe('b')
    ;(merged.onFocus as () => void)()
    ;(merged.onBlur as () => void)()
    expect(calls).toEqual(['one', 'two', 'blur'])
  })
})
