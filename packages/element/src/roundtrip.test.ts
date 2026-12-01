// @vitest-environment jsdom

// <writeon-editor> submits HTML by default and reads it back on the next
// edit. That must not lose anything the editor can produce: every node and
// mark of its schema goes through toHTML → fromHTML here and must come back
// equal.
import { advancedSchema } from '@writeon/advanced/schema'
import { createSchema } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { describe, expect, it } from 'vitest'
import { everything } from './everything.fixture'

const extensions = [...basic(), advancedSchema()]

function names(
  node: { type: string; content?: unknown[]; marks?: { type: string }[] },
  into: Set<string>,
) {
  into.add(node.type)
  for (const mark of node.marks ?? []) into.add(mark.type)
  for (const child of node.content ?? []) names(child as never, into)
  return into
}

describe('HTML round trip of the <writeon-editor> schema', () => {
  it('covers every node and mark of the schema', () => {
    const schema = createSchema(extensions)
    const used = names(everything as never, new Set())
    const missing = [...Object.keys(schema.nodes), ...Object.keys(schema.marks)].filter(
      (name) => !used.has(name),
    )
    // A new node or mark must be added to `everything` above.
    expect(missing).toEqual([])
  })

  it('loses nothing: toHTML → fromHTML gives the same document', () => {
    const html = toHTML(everything, { extensions })
    expect(fromHTML(html, { extensions })).toEqual(everything)
  })

  it('is stable: a second round gives the same HTML', () => {
    const html = toHTML(everything, { extensions })
    expect(toHTML(fromHTML(html, { extensions }), { extensions })).toBe(html)
  })
})
