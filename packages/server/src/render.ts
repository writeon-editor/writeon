import type { DocJSON } from '@mfsv-rte/core'
import { type ToHTMLOptions, toHTML } from '@mfsv-rte/html'

/** Options for `toSafeHTML()`; the same as `toHTML()` from `@mfsv-rte/html`. */
export type ToSafeHTMLOptions = ToHTMLOptions

/**
 * Render a document to an HTML string without a DOM. Safe by construction:
 * only tags produced by the schema are emitted, all text and attribute values
 * are escaped, event-handler attributes are never written and URLs are checked
 * again. Pass a document that went through `validate()`; a document that does
 * not fit the schema throws. The same renderer as `toHTML()` in `@mfsv-rte/html`.
 *
 * @example
 * ```ts
 * const html = toSafeHTML(storedDoc, { extensions })
 * ```
 */
export function toSafeHTML(doc: DocJSON, options: ToSafeHTMLOptions): string {
  return toHTML(doc, options)
}
