import { createSchema, type Extension } from '@mfsv-rte/core/extension'
import type { Schema } from 'prosemirror-model'

const cache = new WeakMap<readonly Extension[], Schema>()

/** One schema per extensions array, so repeated calls stay cheap. */
export function schemaFor(extensions: readonly Extension[]): Schema {
  let schema = cache.get(extensions)
  if (!schema) {
    schema = createSchema(extensions)
    cache.set(extensions, schema)
  }
  return schema
}
