// @vitest-environment jsdom
import { basic } from '@mfsv-rte/core/presets'
import { basicToolbarItems } from '@mfsv-rte/ui'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { EditorContent, toVueProps, useEditor, useLinkPopover, useToolbar } from './index'

const extensions = basic()
const items = basicToolbarItems({ exclude: ['undo', 'redo'] })

describe('Vue UI hooks', () => {
  it('converts neutral props to Vue props', () => {
    const props = toVueProps({
      attrs: { tabindex: 0, 'aria-label': 'x', hidden: undefined },
      on: { keydown: () => {}, mousedown: () => {} },
    })
    expect(Object.keys(props).sort()).toEqual([
      'aria-label',
      'onKeydown',
      'onMousedown',
      'tabindex',
    ])
  })

  it('renders an accessible toolbar and a working link form', async () => {
    const App = defineComponent(() => {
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
      const link = useLinkPopover(editor, { shortcut: false })
      return () =>
        h('div', [
          h('div', { ...toolbar.getRootProps(), 'data-testid': 'toolbar' }, [
            ...toolbar.items.map((item) =>
              h('button', { key: item.id, ...toolbar.getItemProps(item.id) }, item.id),
            ),
            h(
              'button',
              {
                ...toolbar.getCustomItemProps('link', link.getTriggerProps()),
                'data-testid': 'link',
              },
              'link',
            ),
          ]),
          link.state.value.open
            ? h('form', link.getFormProps(), [
                h('input', { ...link.getInputProps(), 'data-testid': 'href' }),
              ])
            : null,
          h(EditorContent, { editor }),
        ])
    })
    const wrapper = mount(App, { attachTo: document.body })
    await nextTick()
    expect(wrapper.find('[data-testid="toolbar"]').attributes('role')).toBe('toolbar')
    // Exactly one Tab stop, including the link trigger (buttons are focusable by default).
    const stops = wrapper
      .findAll('[data-testid="toolbar"] button')
      .filter((b) => (b.element as HTMLButtonElement).tabIndex === 0)
    expect(stops).toHaveLength(1)
    expect(wrapper.find('[data-testid="link"]').attributes('tabindex')).toBe('-1')

    await wrapper.find('[data-testid="link"]').trigger('click')
    const input = wrapper.find('[data-testid="href"]')
    expect((input.element as HTMLInputElement).value).toBe('https://')
    await input.setValue('https://epa.uz')
    await nextTick()
    expect((wrapper.find('[data-testid="href"]').element as HTMLInputElement).value).toBe(
      'https://epa.uz',
    )
    wrapper.unmount()
  })
})
