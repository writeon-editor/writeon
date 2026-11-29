/**
 * Convert between `DocJSON` and Markdown (`toMarkdown`, `fromMarkdown`),
 * extensible with your own rules.
 *
 * @packageDocumentation
 * @module @mfsv-rte/markdown
 */

export type { FromMarkdownOptions, MarkdownParseContext, MarkdownRule } from './parse'
export { fromMarkdown } from './parse'
export type {
  MarkdownMarkSerializer,
  MarkdownSerializeContext,
  ToMarkdownOptions,
} from './serialize'
export { toMarkdown } from './serialize'
