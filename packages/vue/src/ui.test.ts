// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { video } from '@writeon/advanced/video'
import type { Editor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { basicBlockTypeItems, basicToolbarItems } from '@writeon/ui'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import {
  EditorContent,
  toVueProps,
  type UseMenuResult,
  useEditor,
  useLinkPopover,
  useMenu,
  useToolbar,
  useVideoDialog,
} from './index'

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
    await input.setValue('https://example.com')
    await nextTick()
    expect((wrapper.find('[data-testid="href"]').element as HTMLInputElement).value).toBe(
      'https://example.com',
    )
    wrapper.unmount()
  })
})

describe('useMenu', () => {
  it('passes openMenu and close options to the controller', async () => {
    let menu: UseMenuResult | undefined
    const Menu = defineComponent(() => {
      const editor = useEditor({ extensions, label: 'Text' })
      const result = useMenu(editor, { items: basicBlockTypeItems(), label: 'Text style' })
      menu = result
      return () =>
        h('div', [
          h('button', { ...result.getTriggerProps(), 'data-testid': 'trigger' }),
          h(
            'div',
            result.getMenuProps(),
            result.items.map((item) =>
              h('div', { key: item.id, ...result.getItemProps(item.id) }, item.label),
            ),
          ),
          h(EditorContent, { editor }),
        ])
    })
    const wrapper = mount(Menu, { attachTo: document.body })
    const trigger = wrapper.get('[data-testid="trigger"]').element

    menu?.openMenu('last')
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(document.activeElement?.textContent).toBe(menu?.items[menu.items.length - 1]?.label)

    menu?.close({ focus: 'none' })
    await nextTick()
    expect(document.activeElement).not.toBe(trigger)

    // Closing before the item got focus must not let that focus land later.
    menu?.openMenu()
    await nextTick()
    menu?.close()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(document.activeElement).toBe(trigger)
    wrapper.unmount()
  })
})

describe('useVideoDialog', () => {
  it('adds a video from a link through the dialog', async () => {
    let seenEditor: Editor | undefined
    const Videos = defineComponent(() => {
      const editor = useEditor({ extensions: [...basic(), video()], label: 'Text' })
      seenEditor = editor
      const dialog = useVideoDialog(editor, { idPrefix: 'v' })
      return () =>
        h('div', [
          h('button', { ...dialog.getTriggerProps(), 'data-testid': 'trigger' }),
          dialog.state.value.open
            ? h('div', dialog.getDialogProps(), [
                h('h2', dialog.getTitleProps(), 'Video'),
                h('form', dialog.getFormProps(), [
                  h('input', { ...dialog.getUrlInputProps(), 'data-testid': 'url' }),
                  h('p', dialog.getUrlHintProps(), dialog.state.value.providers.join(', ')),
                  h('input', { ...dialog.getTitleInputProps(), 'data-testid': 'title' }),
                  h('p', dialog.getErrorProps(), dialog.state.value.error ?? ''),
                  h('button', { type: 'submit', 'data-testid': 'submit' }, 'Insert'),
                ]),
              ])
            : null,
          h(EditorContent, { editor }),
        ])
    })
    const wrapper = mount(Videos, { attachTo: document.body })
    const trigger = wrapper.get('[data-testid="trigger"]')
    expect(trigger.attributes('aria-label')).toBe('Video')
    await trigger.trigger('click')
    const url = wrapper.get('[data-testid="url"]')
    expect(url.attributes('aria-describedby')).toBe('v-url-hint')
    await url.setValue('https://example.com')
    await wrapper.get('form').trigger('submit')
    expect(url.attributes('aria-invalid')).toBe('true')
    await url.setValue('https://vimeo.com/76979871#t=10s')
    await wrapper.get('[data-testid="title"]').setValue('Our story')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.find('[data-testid="url"]').exists()).toBe(false)
    expect(seenEditor?.getJSON().content?.[0]).toEqual({
      type: 'video',
      attrs: { provider: 'vimeo', id: '76979871', title: 'Our story', start: 10 },
    })
    wrapper.unmount()
  })
})
