// @vitest-environment jsdom
import type { Command, Editor } from '@mfsv-rte/core'
import { toggleBold } from '@mfsv-rte/core/commands'
import { basic } from '@mfsv-rte/core/presets'
import { mount } from '@vue/test-utils'
import { AllSelection } from 'prosemirror-state'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { EditorContent, useEditor, useEditorState } from './index'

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

function setup(onChange = vi.fn()) {
  const editable = ref(true)
  let editor: Editor | null = null
  let renders = 0
  const App = defineComponent(() => {
    const ed = useEditor({
      extensions,
      label: 'Test editor',
      editable,
      onChange,
      content: {
        type: 'doc',
        schemaVersion: 1,
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hello' }] }],
      },
    })
    const isBold = useEditorState(ed, (s) => s.marks.has('bold'))
    editor = ed
    return () => {
      renders++
      return h('div', [
        h(
          'button',
          { 'aria-pressed': String(isBold.value), onClick: () => ed.run(toggleBold()) },
          'B',
        ),
        h(EditorContent, { editor: ed }),
      ])
    }
  })
  const wrapper = mount(App, { attachTo: document.body })
  return { wrapper, editable, onChange, editor: () => editor as Editor, renders: () => renders }
}

describe('@mfsv-rte/vue', () => {
  it('mounts the editor with accessible semantics', () => {
    const { wrapper } = setup()
    const el = wrapper.find('[role="textbox"]')
    expect(el.exists()).toBe(true)
    expect(el.attributes('aria-label')).toBe('Test editor')
    expect(el.text()).toBe('hello')
    wrapper.unmount()
  })

  it('useEditorState updates only when the value changes', async () => {
    const { wrapper, editor, renders } = setup()
    const before = renders()
    editor().run(insert('x'))
    await Promise.resolve()
    await nextTick()
    expect(renders()).toBe(before)

    editor().run(selectAll)
    await wrapper.find('button').trigger('click')
    await Promise.resolve()
    await nextTick()
    expect(wrapper.find('button').attributes('aria-pressed')).toBe('true')
    wrapper.unmount()
  })

  it('reacts to an editable ref', async () => {
    const { wrapper, editable } = setup()
    editable.value = false
    await nextTick()
    expect(wrapper.find('[role="textbox"]').attributes('aria-readonly')).toBe('true')
    wrapper.unmount()
  })

  it('calls onChange and destroys the editor on unmount', () => {
    const { wrapper, editor, onChange } = setup()
    editor().run(insert('x'))
    expect(onChange).toHaveBeenCalledTimes(1)
    const ed = editor()
    wrapper.unmount()
    expect(() => ed.run(insert('y'))).toThrow(/destroyed/)
  })
})
