import { DEFAULT_PROTOCOLS } from '@writeon/core'
import { createSchema, type Extension } from '@writeon/core/extension'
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

/** The URL protocols of the `link()` extension (`link({ protocols })`), or the defaults. */
export function linkProtocols(schema: Schema): readonly string[] {
  const spec = schema.marks.link?.spec as { protocols?: readonly string[] } | undefined
  return spec?.protocols ?? DEFAULT_PROTOCOLS
}
