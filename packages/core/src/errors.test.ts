// Common mistakes (often made by coding assistants) must fail loudly, with a
// message that says how to fix them.
import { describe, expect, it } from 'vitest'
import { setHeading, toggleBold } from './commands'
import { docFromJSON } from './doc'
import { createEditor } from './editor'
import { createSchema } from './extension'
import { basic } from './presets'
import type { Command, DocJSON } from './types'

const extensions = basic()
const doc = (...content: unknown[]) => ({ type: 'doc', schemaVersion: 1, content }) as DocJSON

describe('loading documents', () => {
  it('names the missing node and points at advancedSchema() and validate()', () => {
    const load = () => createEditor({ extensions, label: 'x', content: doc({ type: 'table' }) })
    expect(load).toThrow(/"table" node, but none of the extensions defines it/)
    expect(load).toThrow(/advancedSchema\(\)/)
    expect(load).toThrow(/validate\(\) from @mfsv-rte\/server/)
  })

  it('names the missing mark', () => {
    const content = doc({
      type: 'paragraph',
      content: [{ type: 'text', text: 'a', marks: [{ type: 'highlight' }] }],
    })
    expect(() => createEditor({ extensions, label: 'x', content })).toThrow(
      /"highlight" mark, but none of the extensions defines it/,
    )
  })

  it('explains content that does not fit the schema', () => {
    const content = doc({ type: 'bulletList', content: [{ type: 'paragraph' }] })
    expect(() => createEditor({ extensions, label: 'x', content })).toThrow(
      /\[mfsv-rte\] The document does not fit the schema: .*bulletList/,
    )
  })

  it('accepts an empty document', () => {
    const editor = createEditor({ extensions, label: 'x', content: doc() })
    expect(editor.isEmpty).toBe(true)
    expect(docFromJSON(createSchema(extensions), doc()).childCount).toBe(1)
  })
})

describe('command factories', () => {
  const editor = () => createEditor({ extensions, label: 'x' })
  const factory = toggleBold as unknown as Command

  it('throws when run() gets the factory instead of a command', () => {
    expect(() => editor().run(factory)).toThrow(/editor\.run\(toggleBold\(\)\)/)
  })

  it('throws in can() and in transactions too', () => {
    expect(() => editor().can(factory)).toThrow(/editor\.can\(\) got a command factory/)
    expect(() =>
      editor().transaction((tx) => {
        tx.run(setHeading as unknown as Command)
      }),
    ).toThrow(/tx\.run\(\) got a command factory/)
  })

  it('still runs real commands', () => {
    expect(editor().can(toggleBold())).toBe(true)
  })
})

describe('extension setup', () => {
  it('says how to configure a preset instead of adding an extension twice', () => {
    expect(() => createEditor({ extensions: [...basic(), ...basic()], label: 'x' })).toThrow(
      /configure it through the preset/,
    )
  })
})
