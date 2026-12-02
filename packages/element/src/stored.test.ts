// @vitest-environment jsdom
/// <reference types="node" />
// The promise in docs/guide/stability.md: every 1.x release reads every
// document stored since 0.1.0, as JSON or as HTML, and renders it to the same
// HTML throughout 1.x.
//
// stored/<release>.json is a document as that published release stored it
// (made with the npm packages, not with this repository), and
// stored/<release>.html is what its toHTML() made of it (what a form with
// <writeon-editor> stored). stored/1.x/<release>.html is what every 1.x
// release renders:
//
//   0.1.0  basic() + advancedSchema()
//   0.2.0  also textAlign, fontFamily, textColor and embed (core 0.2.0, advanced 0.1.1)
//   1.0.0-rc.1  align: 'justify' (core, advanced and html 1.0.0-rc.1)
//
// Never edit stored/*.json or stored/*.html. A new node, mark or attribute
// gets a new fixture, made with that release from npm, next to them. Change
// stored/1.x/*.html only when the HTML only gains something (a new attribute)
// and the changeset says so; a 2.0 that changes the HTML adds stored/2.x/.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { embed } from '@writeon/advanced/embed'
import { fontFamily, textAlign, textColor } from '@writeon/advanced/formatting'
import { advancedSchema } from '@writeon/advanced/schema'
import { type DocJSON, migrateDoc } from '@writeon/core'
import { createSchema, type Extension } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { toSafeHTML, validate } from '@writeon/server'
import { describe, expect, it } from 'vitest'

// A path, not a URL: jsdom replaces the URL class.
const dir = join(import.meta.dirname, 'stored')
const read = (name: string): string => readFileSync(join(dir, name), 'utf8')
const releases = readdirSync(dir)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.slice(0, -'.json'.length))

// The configuration the 0.1.0 document was stored with.
const first: Extension[] = [...basic(), advancedSchema()]
// Every extension that adds to the document format.
const all: Extension[] = [
  ...first,
  textAlign(),
  fontFamily({ fonts: [{ id: 'serif', label: 'Serif', css: 'Georgia, serif' }] }),
  textColor({ colors: [{ id: 'red', label: 'Red', value: '#b91c1c' }] }),
  embed({
    kinds: [
      {
        id: 'note',
        label: 'Note',
        props: {
          title: { type: 'string', label: 'Title' },
          count: { type: 'number', label: 'Count' },
          open: { type: 'boolean', label: 'Open' },
        },
      },
    ],
  }),
]

type Named = { type: string; content?: unknown[]; marks?: { type: string }[] }
function names(node: Named, into: Set<string>): Set<string> {
  into.add(node.type)
  for (const mark of node.marks ?? []) into.add(mark.type)
  for (const child of node.content ?? []) names(child as Named, into)
  return into
}

it('the stored documents have every node and mark of every extension', () => {
  expect(releases).toContain('0.1.0')
  const used = new Set<string>()
  for (const release of releases) names(JSON.parse(read(`${release}.json`)) as Named, used)
  const schema = createSchema(all)
  const missing = [...Object.keys(schema.nodes), ...Object.keys(schema.marks)].filter(
    (name) => !used.has(name),
  )
  // Store a document with the new node or mark using that release, as a new fixture.
  expect(missing).toEqual([])
})

describe.each(releases)('a document stored by %s', (release) => {
  const stored = JSON.parse(read(`${release}.json`)) as DocJSON
  const html = read(`1.x/${release}.html`).trimEnd()
  const storedHTML = read(`${release}.html`).trimEnd()
  const configs: [string, Extension[]][] =
    release === '0.1.0'
      ? [
          ['its own extensions', first],
          ['every extension', all],
        ]
      : [['every extension', all]]

  it('migrates to the current format', () => {
    expect(migrateDoc(stored).content).toEqual(stored.content)
  })

  describe.each(configs)('with %s', (_, extensions) => {
    it('passes validate() in strict mode, with nothing removed', () => {
      const result = validate(stored, { extensions, mode: 'strict' })
      expect(result.ok && result.removed).toEqual([])
    })

    it('reads the HTML that release stored back to the same document', () => {
      const expected = validate(stored, { extensions })
      if (!expected.ok) throw new Error(JSON.stringify(expected.errors))
      expect(fromHTML(storedHTML, { extensions })).toEqual(expected.doc)
    })

    it('renders to the same HTML in every 1.x release', () => {
      expect(toHTML(stored, { extensions })).toBe(html)
    })

    it('renders what validate() returns to the same safe HTML', () => {
      const result = validate(stored, { extensions })
      if (!result.ok) throw new Error(JSON.stringify(result.errors))
      expect(toSafeHTML(result.doc, { extensions })).toBe(html)
    })
  })
})
