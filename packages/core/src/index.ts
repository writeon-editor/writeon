/**
 * The editor: `createEditor`, the document format (`DocJSON`) and its
 * migrations, URL rules and helpers.
 *
 * @packageDocumentation
 * @module @mfsv-rte/core
 */

export type { Debounced } from './debounce'
export { debounce } from './debounce'
export { createEditor } from './editor'
export { migrateDoc, SCHEMA_VERSION } from './migrate'
export type {
  Command,
  DocJSON,
  Editor,
  EditorEnableSource,
  EditorLabel,
  EditorOptions,
  EditorSnapshot,
  Extension,
  MarkJSON,
  NodeJSON,
  TransactionScope,
} from './types'
export { DEFAULT_PROTOCOLS, isAllowedUrl } from './url'
