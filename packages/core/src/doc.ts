import type { Node as PMNode, Schema } from 'prosemirror-model'
import { migrateDoc } from './migrate'
import type { DocJSON } from './types'

const VALIDATE_HINT =
  'Documents that come from outside the editor (a request body, an import, another app) ' +
  'should go through validate() from @mfsv-rte/server first: it drops what the schema does not allow.'

/**
 * Turn a `DocJSON` into a ProseMirror document of `schema`: migrates older
 * format versions, accepts an empty document, and checks every node. Throws
 * an error that says how to fix the document (or the extensions) when it does
 * not fit the schema.
 *
 * The editor, `toHTML()` and `toMarkdown()` load documents with it; use it in
 * code that builds on the schema directly.
 *
 * @example
 * ```ts
 * const schema = createSchema(extensions)
 * const node = docFromJSON(schema, saved)
 * ```
 */
export function docFromJSON(schema: Schema, json: DocJSON): PMNode {
  if (
    typeof json !== 'object' ||
    json === null ||
    json.type !== 'doc' ||
    !Array.isArray(json.content)
  ) {
    throw new TypeError(
      '[mfsv-rte] Expected a DocJSON object ({ type: "doc", schemaVersion, content: [...] }). ' +
        'Convert HTML or Markdown first with fromHTML() / fromMarkdown().',
    )
  }
  const { content } = migrateDoc(json)
  if (content.length === 0) return schema.topNodeType.createAndFill() as PMNode
  try {
    const doc = schema.nodeFromJSON({ type: 'doc', content })
    doc.check()
    return doc
  } catch (error) {
    throw explain(error)
  }
}

function explain(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error)
  const node = message.match(/^Unknown node type: (\S+)/)?.[1]
  const mark = message.match(/^There is no mark type (\S+) in this schema/)?.[1]
  const missing = node ? `a "${node}" node` : mark ? `a "${mark}" mark` : null
  if (missing) {
    return new RangeError(
      `[mfsv-rte] The document has ${missing}, but none of the extensions defines it. ` +
        'Add the extension that does to the same extensions array everywhere (editor, server, HTML/Markdown); ' +
        'tables, task lists, code blocks, images and mentions come from advancedSchema() in @mfsv-rte/advanced/schema. ' +
        VALIDATE_HINT,
    )
  }
  return new RangeError(
    `[mfsv-rte] The document does not fit the schema: ${message}. ${VALIDATE_HINT}`,
  )
}
