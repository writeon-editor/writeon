// @vitest-environment jsdom
import { createEditor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  basicToolbarItems,
  createToolbar,
  createTooltip,
  mergeElementProps,
  type UIEvent,
} from './index'

const ev = (extra: Partial<UIEvent> = {}): UIEvent =>
  ({ preventDefault: () => {}, currentTarget: null, target: null, ...extra }) as UIEvent

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function setup(options = {}) {
  const tooltip = createTooltip({ idPrefix: 't', ...options })
  const off = tooltip.subscribe(() => {})
  const trigger = (id: string) => tooltip.getTriggerProps(id).on
  return { tooltip, off, trigger, active: () => tooltip.getState().activeId }
}

describe('tooltip', () => {
  it('shows on hover after the delay and hides after leaving', () => {
    const { trigger, active, off } = setup()
    trigger('bold').pointerenter?.(ev({ pointerType: 'mouse' }))
    vi.advanceTimersByTime(499)
    expect(active()).toBeNull()
    vi.advanceTimersByTime(1)
    expect(active()).toBe('bold')
    trigger('bold').pointerleave?.(ev())
    vi.advanceTimersByTime(150)
    expect(active()).toBeNull()
    off()
  })

  it('stays open while the pointer is over the tooltip (hoverable)', () => {
    const { tooltip, trigger, active, off } = setup()
    tooltip.show('bold')
    trigger('bold').pointerleave?.(ev())
    vi.advanceTimersByTime(100)
    tooltip.getTooltipProps('bold').on.pointerenter?.(ev())
    vi.advanceTimersByTime(1000)
    expect(active()).toBe('bold')
    tooltip.getTooltipProps('bold').on.pointerleave?.(ev())
    vi.advanceTimersByTime(150)
    expect(active()).toBeNull()
    off()
  })

  it('shows on keyboard focus and hides on blur', () => {
    const { trigger, active, off } = setup()
    trigger('bold').focus?.(ev())
    vi.advanceTimersByTime(500)
    expect(active()).toBe('bold')
    trigger('bold').blur?.(ev())
    expect(active()).toBeNull()
    off()
  })

  it('Escape dismisses without stopping the event', () => {
    const { tooltip, active, off } = setup()
    tooltip.show('bold')
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    document.body.dispatchEvent(escape)
    expect(active()).toBeNull()
    expect(escape.defaultPrevented).toBe(false)
    off()
  })

  it('ignores touch', () => {
    const { trigger, active, off } = setup()
    trigger('bold').pointerenter?.(ev({ pointerType: 'touch' }))
    vi.advanceTimersByTime(1000)
    expect(active()).toBeNull()
    off()
  })

  it('opens the next tooltip at once while moving along the toolbar', () => {
    const { trigger, active, off } = setup()
    trigger('bold').pointerenter?.(ev({ pointerType: 'mouse' }))
    vi.advanceTimersByTime(500)
    trigger('italic').pointerenter?.(ev({ pointerType: 'mouse' }))
    expect(active()).toBe('italic')
    // Shortly after closing, still no wait…
    trigger('italic').blur?.(ev())
    trigger('code').focus?.(ev())
    expect(active()).toBe('code')
    // …but after the window, the delay applies again.
    trigger('code').blur?.(ev())
    vi.advanceTimersByTime(400)
    trigger('bold').focus?.(ev())
    expect(active()).toBeNull()
    vi.advanceTimersByTime(500)
    expect(active()).toBe('bold')
    off()
  })

  it('hides when the trigger is pressed', () => {
    const { tooltip, trigger, active, off } = setup()
    tooltip.show('bold')
    trigger('bold').mousedown?.(ev())
    expect(active()).toBeNull()
    off()
  })

  it('is hidden from screen readers unless the trigger opts into aria-describedby', () => {
    const { tooltip, off } = setup()
    const props = tooltip.getTooltipProps('bold').attrs
    expect(props.role).toBe('tooltip')
    expect(props['aria-hidden']).toBe('true')
    expect(props.id).toBe('t-bold')
    tooltip.show('bold')
    expect(tooltip.getTriggerProps('bold').attrs['aria-describedby']).toBeUndefined()
    expect(tooltip.getTriggerProps('bold', { describe: true }).attrs['aria-describedby']).toBe(
      't-bold',
    )
    expect(
      tooltip.getTriggerProps('italic', { describe: true }).attrs['aria-describedby'],
    ).toBeUndefined()
    off()
  })
})

describe('combining props', () => {
  it('mergeElementProps keeps later attributes and runs every handler', () => {
    const calls: string[] = []
    const merged = mergeElementProps(
      { attrs: { title: 'a', tabindex: 0 }, on: { focus: () => calls.push('toolbar') } },
      {
        attrs: { title: 'b' },
        on: { focus: () => calls.push('tooltip'), blur: () => calls.push('blur') },
      },
    )
    expect(merged.attrs).toEqual({ title: 'b', tabindex: 0 })
    merged.on.focus?.(ev())
    merged.on.blur?.(ev())
    expect(calls).toEqual(['toolbar', 'tooltip', 'blur'])
  })

  it('title: false removes the native tooltip from toolbar items', () => {
    vi.useRealTimers()
    const el = document.createElement('div')
    const editor = createEditor({ element: el, extensions: basic(), label: 'Text' })
    const items = basicToolbarItems()
    expect(createToolbar(editor, { items }).getItemProps('bold').attrs.title).toBe('Bold (Ctrl+B)')
    expect(
      createToolbar(editor, { items, title: false }).getItemProps('bold').attrs.title,
    ).toBeUndefined()
    editor.destroy()
  })
})
