import {
  blockquote,
  bold,
  code,
  type HeadingOptions,
  type HistoryOptions,
  hardBreak,
  heading,
  history,
  italic,
  type LinkOptions,
  link,
  list,
  strike,
  underline,
} from '../extensions'
import type { Extension } from '../types'

/** Per-extension settings for `basic()`. `false` leaves an extension out. */
export interface BasicOptions {
  heading?: false | HeadingOptions
  bold?: false
  italic?: false
  underline?: false
  strike?: false
  code?: false
  link?: false | LinkOptions
  list?: false
  blockquote?: false
  hardBreak?: false
  history?: false | HistoryOptions
}

/**
 * The basic editor: paragraphs, headings, bold, italic, underline, strike,
 * inline code, links, lists, blockquotes, line breaks and undo/redo.
 *
 * @example
 * ```ts
 * basic()                                     // everything, defaults
 * basic({ strike: false })                    // without strikethrough
 * basic({ heading: { levels: [2, 3] } })      // only H2 and H3
 * basic({ link: { protocols: ['https'] } })   // https links only
 * ```
 */
export function basic(options: BasicOptions = {}): Extension[] {
  const out: Extension[] = []
  if (options.heading !== false) out.push(heading(options.heading ?? {}))
  // Mark order is nesting order: link first, so a link that changes
  // formatting midway stays one <a> instead of being split.
  if (options.link !== false) out.push(link(options.link ?? {}))
  if (options.bold !== false) out.push(bold())
  if (options.italic !== false) out.push(italic())
  if (options.underline !== false) out.push(underline())
  if (options.strike !== false) out.push(strike())
  if (options.code !== false) out.push(code())
  if (options.list !== false) out.push(list())
  if (options.blockquote !== false) out.push(blockquote())
  if (options.hardBreak !== false) out.push(hardBreak())
  if (options.history !== false) out.push(history(options.history ?? {}))
  return out
}
