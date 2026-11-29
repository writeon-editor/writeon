/**
 * Advanced editing behaviour: task lists, code blocks, image uploads, tables
 * and mentions. Load it lazily and turn it on with
 * `editor.enable(advanced())`; the node types come from `@mfsv-
 * rte/advanced/schema`.
 *
 * @packageDocumentation
 * @module @mfsv-rte/advanced
 */

import type { Extension } from '@mfsv-rte/core'
import { codeBlock } from './code-block'
import { table } from './table'
import { taskList } from './task-list'

export { codeBlock, setCodeBlockLanguage, toggleCodeBlock } from './code-block'
export type {
  ImageAttrs,
  ImageUploadErrorCode,
  ImageUploadOptions,
  UploadContext,
  UploadFn,
  UploadResult,
} from './image'
export { ImageUploadError, imageUpload, insertImage, updateImage, uploadImages } from './image'
export { insertMention, type MentionAttrs } from './mention'
export type { AdvancedSchemaOptions, ImageSourceOptions } from './schema'
export { advancedSchema, isAllowedImageSrc } from './schema'
export {
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  deleteColumn,
  deleteRow,
  deleteTable,
  type InsertTableOptions,
  insertTable,
  mergeCells,
  splitCell,
  table,
  toggleHeaderRow,
} from './table'
export { taskList, toggleTaskChecked, toggleTaskList } from './task-list'
export type {
  FetchUploaderOptions,
  PresignedTarget,
  PresignedUploaderOptions,
} from './uploaders'
export { fetchUploader, presignedUploader } from './uploaders'

/**
 * All advanced behaviour. Pair it with `advancedSchema()` in `createEditor()`.
 *
 * @example
 * ```ts
 * // eager
 * createEditor({ extensions: [...basic(), advancedSchema(), ...advanced()], label })
 * // or on demand, keeping the document, undo history and selection
 * createEditor({ extensions: [...basic(), advancedSchema()], label })
 * await editor.enable(() => import('@mfsv-rte/advanced'))
 * ```
 */
export function advanced(): Extension[] {
  return [taskList(), codeBlock(), table()]
}

/** The default export, so `editor.enable(() => import('@mfsv-rte/advanced'))` works. */
const extensions: Extension[] = /* @__PURE__ */ advanced()
export default extensions
