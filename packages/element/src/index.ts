/**
 * `<writeon-editor>`: Writeon as a web component and form field, for plain
 * HTML, server-rendered pages (Laravel Blade, Symfony Twig, Django…) and any
 * framework. Importing this module registers the element.
 *
 * @example
 * ```html
 * <link rel="stylesheet" href="…/@writeon/element/dist/style.css" />
 * <script type="module">import '@writeon/element'</script>
 *
 * <writeon-editor label="Article text">
 *   <textarea name="body">{{ $post->body }}</textarea>
 * </writeon-editor>
 * ```
 *
 * @packageDocumentation
 * @module @writeon/element
 */
import { WriteonEditor } from './element'

export { WriteonEditor, type WriteonFormat } from './element'

/**
 * Register the element under `name` (default `writeon-editor`). Called on
 * import; call it again for another tag name. Does nothing without a DOM or
 * when the name is taken.
 */
export function defineWriteonEditor(name = 'writeon-editor'): void {
  if (typeof customElements === 'undefined' || customElements.get(name)) return
  // A subclass per extra name: one class cannot be defined twice.
  customElements.define(
    name,
    name === 'writeon-editor' ? WriteonEditor : class extends WriteonEditor {},
  )
}

defineWriteonEditor()
