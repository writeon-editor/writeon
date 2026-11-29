import type { ElementProps, UIEventName } from './props'

const listeners = new WeakMap<Element, Partial<Record<UIEventName, EventListener>>>()

/**
 * Apply prop-getter output to a DOM element, for use without a framework.
 * Call it again after every state change; old listeners are replaced.
 *
 * @example
 * ```ts
 * const toolbar = createToolbar(editor, { items: basicToolbarItems() })
 * const render = () => {
 *   applyProps(root, toolbar.getRootProps())
 *   for (const item of toolbar.items) applyProps(buttons[item.id], toolbar.getItemProps(item.id))
 * }
 * toolbar.subscribe(render)
 * render()
 * ```
 */
export function applyProps(element: HTMLElement, props: ElementProps): void {
  for (const [name, value] of Object.entries(props.attrs)) {
    if (name === 'value' && 'value' in element) {
      const input = element as HTMLInputElement
      if (input.value !== String(value ?? '')) input.value = String(value ?? '')
      continue
    }
    if (name === 'checked' && 'checked' in element) {
      // The property, not the attribute: the attribute is only the initial state.
      ;(element as HTMLInputElement).checked = value === true
      continue
    }
    if (value === undefined || value === false) element.removeAttribute(name)
    else element.setAttribute(name, value === true ? '' : String(value))
  }
  const previous = listeners.get(element) ?? {}
  const next: Partial<Record<UIEventName, EventListener>> = {}
  for (const [name, handler] of Object.entries(props.on) as [UIEventName, (e: Event) => void][]) {
    const old = previous[name]
    if (old) element.removeEventListener(name, old)
    const listener: EventListener = (event) => handler(event)
    element.addEventListener(name, listener)
    next[name] = listener
  }
  for (const [name, old] of Object.entries(previous) as [UIEventName, EventListener][]) {
    if (!(name in next)) element.removeEventListener(name, old)
  }
  listeners.set(element, next)
}
