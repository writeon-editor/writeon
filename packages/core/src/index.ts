/**
 * The editor: `createEditor`, the document format (`DocJSON`) and its
 * migrations, URL rules and helpers.
 *
 * @packageDocumentation
 * @module @writeon/core
 */

export type { Debounced } from './debounce'
export { debounce } from './debounce'
export { createEditor } from './editor'
export { migrateDoc, SCHEMA_VERSION } from './migrate'
export type {
  Command,
  DocJSON,
  Editor,
  EditorExtendSource,
  EditorLabel,
  EditorOptions,
  EditorSnapshot,
  Extension,
  HeadingLevel,
  MarkJSON,
  NodeJSON,
  TransactionScope,
} from './types'
export { DEFAULT_PROTOCOLS, isAllowedUrl } from './url'
