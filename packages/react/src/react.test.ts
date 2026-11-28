// @vitest-environment jsdom
import type { Command, Editor } from '@mfsv-rte/core'
import { toggleBold } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { AllSelection } from 'prosemirror-state'
import { createElement, Fragment, StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EditorContent, type UseEditorOptions, useEditor, useEditorState } from './index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const extensions = basic()
const selectAll: Command = (state, dispatch) => {
  dispatch?.(state.tr.setSelection(new AllSelection(state.doc)))
  return true
}
const insert =
  (text: string): Command =>
  (state, dispatch) => {
    dispatch?.(state.tr.insertText(text))
    return true
  }
const content = {
  type: 'doc' as const,
  schemaVersion: 1,
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hello' }] }],
}
const nextTask = (): Promise<void> => new Promise((r) => setTimeout(r, 0))

let current: Editor | null = null
let renders = 0
function App(props: Partial<UseEditorOptions>) {
  const editor = useEditor({ extensions, label: 'Test editor', content, ...props })
  const isBold = useEditorState(editor, (s) => s.marks.has('bold'))
  current = editor
  renders++
  return createElement(
    Fragment,
    null,
    createElement(
      'button',
      { 'aria-pressed': isBold, onClick: () => editor.run(toggleBold()) },
      'B',
    ),
    createElement(EditorContent, { editor, className: 'my-editor', ...{ 'data-testid': 'ed' } }),
  )
}

afterEach(() => {
  cleanup()
  current = null
  renders = 0
})

describe('@mfsv-rte/react', () => {
  it('mounts the editor with accessible semantics and passes props to the div', () => {
    const { getByTestId } = render(createElement(App))
    const wrapper = getByTestId('ed')
    expect(wrapper.className).toBe('my-editor')
    expect(wrapper.hasAttribute('role')).toBe(false)
    const el = wrapper.firstElementChild as HTMLElement
    expect(el.getAttribute('role')).toBe('textbox')
    expect(el.getAttribute('aria-label')).toBe('Test editor')
    expect(el.textContent).toBe('hello')
  })

  it('survives StrictMode double mounting', async () => {
    const { getByTestId } = render(createElement(StrictMode, null, createElement(App)))
    await act(nextTask)
    const editor = current as Editor
    expect(() => editor.run(insert('x'))).not.toThrow()
    expect(getByTestId('ed').firstElementChild?.getAttribute('contenteditable')).toBe('true')
  })

  it('useEditorState re-renders only when the selected value changes', async () => {
    const { getByRole } = render(createElement(App))
    const editor = current as Editor
    const button = getByRole('button')
    expect(button.getAttribute('aria-pressed')).toBe('false')

    const before = renders
    await act(async () => {
      editor.run(insert('x'))
      await Promise.resolve()
    })
    expect(renders).toBe(before) // bold did not change

    await act(async () => {
      editor.run(selectAll)
      fireEvent.click(button)
      await Promise.resolve()
    })
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('keeps ProseMirror attributes when the wrapper className changes', () => {
    function Styled({ cls }: { cls: string }) {
      const editor = useEditor({ extensions, label: 'Test editor' })
      return createElement(EditorContent, { editor, className: cls, ...{ 'data-testid': 'ed' } })
    }
    const { rerender, getByTestId } = render(createElement(Styled, { cls: 'a' }))
    rerender(createElement(Styled, { cls: 'b' }))
    expect(getByTestId('ed').className).toBe('b')
    expect(getByTestId('ed').firstElementChild?.className).toBe('ProseMirror')
  })

  it('always calls the latest onChange', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = render(createElement(App, { onChange: first }))
    rerender(createElement(App, { onChange: second }))
    act(() => {
      current?.run(insert('x'))
    })
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('applies editable changes', () => {
    const { rerender, getByTestId } = render(createElement(App, { editable: false }))
    const el = () => getByTestId('ed').firstElementChild as HTMLElement
    expect(el().getAttribute('aria-readonly')).toBe('true')
    rerender(createElement(App, { editable: true }))
    expect(el().hasAttribute('aria-readonly')).toBe(false)
  })

  it('destroys the editor after unmount', async () => {
    const { unmount } = render(createElement(App))
    const editor = current as Editor
    unmount()
    await nextTask()
    expect(() => editor.run(insert('x'))).toThrow(/destroyed/)
  })
})
