/**
 * The parts of a DOM event the controllers use. React's synthetic events and
 * native events both satisfy it, so adapters can pass either.
 */
export interface UIEvent {
  preventDefault(): void
  readonly key?: string
  readonly metaKey?: boolean
  readonly ctrlKey?: boolean
  readonly shiftKey?: boolean
  readonly altKey?: boolean
  readonly currentTarget: EventTarget | null
  readonly target: EventTarget | null
}

export type UIEventName = 'click' | 'keydown' | 'mousedown' | 'focus' | 'submit' | 'input'

/**
 * Framework-neutral element props returned by prop getters. Adapters convert
 * them: React → `onClick`, `tabIndex`; Vue → `onClick`, `onKeydown`.
 * Attribute values of `undefined` or `false` mean "leave the attribute out".
 */
export interface ElementProps {
  attrs: Record<string, string | number | boolean | undefined>
  on: Partial<Record<UIEventName, (event: UIEvent) => void>>
}
