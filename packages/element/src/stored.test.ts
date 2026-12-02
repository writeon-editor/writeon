/// <reference types="node" />
// The promise in docs/guide/stability.md: every 1.x release reads every
// document stored since 0.1.0, and renders it to the same HTML.
//
// stored/<release>.json is a document as that published release stored it
// (made with the npm packages, not with this repository), and
// stored/<release>.html is what its toHTML() made of it:
//
//   0.1.0  basic() + advancedSchema()
//   0.2.0  also textAlign, fontFamily, textColor and embed (core 0.2.0, advanced 0.1.1)
//
// Never edit these files. A new node, mark or attribute gets a new fixture,
// made with that release from npm, next to them. Change an .html file only in
// a major release, or in a minor one when the HTML only gains something (a new
// attribute) and its changeset says so.
import { readdirSync, readFileSync } from 'node:fs'
import { embed } from '@writeon/advanced/embed'
import { fontFamily, textAlign, textColor } from '@writeon/advanced/formatting'
import { advancedSchema } from '@writeon/advanced/schema'
import { type DocJSON, migrateDoc } from '@writeon/core'
import { createSchema, type Extension } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { toHTML } from '@writeon/html'
import { toSafeHTML, validate } from '@writeon/server'
import { describe, expect, it } from 'vitest'

const dir = new URL('./stored/', import.meta.url)
const read = (name: string): string => readFileSync(new URL(name, dir), 'utf8')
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
  const html = read(`${release}.html`).trimEnd()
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

    it('renders to the same HTML as when it was stored', () => {
      expect(toHTML(stored, { extensions })).toBe(html)
    })

    it('renders what validate() returns to the same safe HTML', () => {
      const result = validate(stored, { extensions })
      if (!result.ok) throw new Error(JSON.stringify(result.errors))
      expect(toSafeHTML(result.doc, { extensions })).toBe(html)
    })
  })
})
