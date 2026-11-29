/**
 * The parts of a DOM event the controllers use. React's synthetic events and
 * native events both satisfy it, so adapters can pass either.
 */
export interface UIEvent {
  preventDefault(): void
  readonly key?: string
  /** For pointer events: 'mouse', 'pen' or 'touch'. */
  readonly pointerType?: string
  readonly metaKey?: boolean
  readonly ctrlKey?: boolean
  readonly shiftKey?: boolean
  readonly altKey?: boolean
  readonly currentTarget: EventTarget | null
  readonly target: EventTarget | null
}

export type UIEventName =
  | 'click'
  | 'keydown'
  | 'mousedown'
  | 'focus'
  | 'blur'
  | 'focusin'
  | 'focusout'
  | 'submit'
  | 'input'
  | 'change'
  | 'pointerenter'
  | 'pointerleave'

/**
 * Framework-neutral element props returned by prop getters. Adapters convert
 * them: React → `onClick`, `tabIndex`; Vue → `onClick`, `onKeydown`.
 * Attribute values of `undefined` or `false` mean "leave the attribute out".
 */
export interface ElementProps {
  attrs: Record<string, string | number | boolean | undefined>
  on: Partial<Record<UIEventName, (event: UIEvent) => void>>
}

/**
 * Combine props from several controllers for one element (e.g. a toolbar
 * button with a tooltip). Later attributes win; handlers for the same event
 * all run, in order.
 */
export function mergeElementProps(...all: ElementProps[]): ElementProps {
  const attrs: ElementProps['attrs'] = {}
  const handlers: Partial<Record<UIEventName, ((event: UIEvent) => void)[]>> = {}
  for (const props of all) {
    Object.assign(attrs, props.attrs)
    for (const [name, handler] of Object.entries(props.on) as [
      UIEventName,
      (e: UIEvent) => void,
    ][]) {
      if (!handler) continue
      if (!handlers[name]) handlers[name] = []
      handlers[name]?.push(handler)
    }
  }
  const on: ElementProps['on'] = {}
  for (const [name, list] of Object.entries(handlers) as [
    UIEventName,
    ((e: UIEvent) => void)[],
  ][]) {
    on[name] = (event) => {
      for (const handler of list) handler(event)
    }
  }
  return { attrs, on }
}
