/**
 * Paste plain-text Markdown as formatted content (`markdownPaste`). The parser
 * loads lazily.
 *
 * @packageDocumentation
 * @module @mfsv-rte/markdown/paste
 */

import { defineExtension, type Extension } from '@mfsv-rte/core/extension'
import { Slice } from 'prosemirror-model'
import { Plugin } from 'prosemirror-state'

type ParseModule = typeof import('./parse')

let parser: ParseModule | undefined
let loading: Promise<unknown> | undefined

/** Start loading the Markdown parser (marked). Safe to call many times. */
function preload(): void {
  loading ??= import('./parse').then(
    (module) => {
      parser = module
    },
    () => {
      // A failed load (offline, blocked chunk) only means plain-text pastes; allow a retry.
      loading = undefined
    },
  )
}

// Block syntax at a line start, or unmistakable inline syntax.
const BLOCK = /^(#{1,6}[ \t]|[-*+][ \t]|\d{1,9}[.)][ \t]|>|```|~~~)/m
const INLINE = /\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\s]+\)|`[^`\n]+`/

/** Whether plain text looks like Markdown worth formatting on paste. */
export function looksLikeMarkdown(text: string): boolean {
  return BLOCK.test(text) || INLINE.test(text)
}

/** Options for `markdownPaste()`. */
export interface MarkdownPasteOptions {
  /**
   * When to load the parser: on the editor's first focus (default), right
   * away, or never on its own (call nothing; pastes stay plain until another
   * import of `@mfsv-rte/markdown` loads it).
   */
  preload?: 'focus' | 'now' | false
}

/**
 * Format Markdown pasted as plain text (from a chat, a terminal, a `.md`
 * file). Pastes that carry HTML are left to the normal HTML handling, and
 * paste-as-plain-text (Shift+Mod+V) is never formatted.
 *
 * The parser (marked, ~19 KB gzip) is not part of your main bundle: it loads
 * in the background on the editor's first focus. A paste before it has
 * loaded goes in as plain text.
 *
 * @example
 * ```ts
 * import { markdownPaste } from '@mfsv-rte/markdown/paste'
 * createEditor({ extensions: [...basic(), markdownPaste()], label: 'Text' })
 * ```
 */
export const markdownPaste: (options?: MarkdownPasteOptions) => Extension =
  /* @__PURE__ */ defineExtension((options: MarkdownPasteOptions = {}) => ({
    name: 'markdownPaste',
    plugins: () => {
      const when = options.preload ?? 'focus'
      if (when === 'now' && typeof window !== 'undefined') preload()
      return [
        new Plugin({
          props: {
            handleDOMEvents: {
              focus: () => {
                if (when === 'focus') preload()
                return false
              },
            },
            // Returning nothing lets ProseMirror paste the text as plain paragraphs.
            clipboardTextParser: (text, _context, plain, view) => {
              if (plain || !parser || !looksLikeMarkdown(text)) return null as unknown as Slice
              try {
                const doc = parser.markdownToNode(text.replace(/\r\n?/g, '\n'), view.state.schema)
                return Slice.maxOpen(doc.content)
              } catch {
                // Too long or unparseable: fall back to plain text.
                return null as unknown as Slice
              }
            },
          },
        }),
      ]
    },
  }))

/** @internal For tests: wait for a started preload. */
export function whenLoaded(): Promise<unknown> {
  preload()
  return loading ?? Promise.resolve()
}
