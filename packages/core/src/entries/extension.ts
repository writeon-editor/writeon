/**
 * Building blocks for writing your own extensions: `defineExtension`,
 * `createSchema`, `docFromJSON`, `markInputRule`.
 *
 * @packageDocumentation
 * @module @mfsv-rte/core/extension
 */

export { docFromJSON } from '../doc'
export { createSchema, defineExtension } from '../extension'
export { markInputRule } from '../input-rules'
export type {
  Command,
  Extension,
  ExtensionContext,
  ExtensionSpec,
  NodeAttribute,
} from '../types'
