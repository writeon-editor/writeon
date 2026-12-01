// Runs inside a fresh app that installed the packed @writeon/* tarballs.
// Plain Node: no DOM, no framework. Each check throws on failure.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

assert.equal(typeof document, 'undefined', 'this test must run without a DOM')

// 1. Every JavaScript entry point imports without a DOM.
// Every installed @writeon package: a new one is checked without editing this list.
const names = readdirSync('node_modules/@writeon')
let entries = 0
for (const name of names) {
  const pkg = JSON.parse(readFileSync(`node_modules/@writeon/${name}/package.json`, 'utf8'))
  for (const [subpath, target] of Object.entries(pkg.exports)) {
    const file = typeof target === 'string' ? target : (target.import ?? target.default)
    if (!file?.endsWith('.js')) continue // package.json, style.css
    const specifier = subpath === '.' ? pkg.name : `${pkg.name}${subpath.slice(1)}`
    await import(specifier)
    entries++
  }
}
console.log(`✓ ${entries} entry points import without a DOM`)

const { createEditor } = await import('@writeon/core')
const { basic } = await import('@writeon/core/presets')
const { toggleBold } = await import('@writeon/core/commands')
const { toHTML, fromHTML } = await import('@writeon/html')
const { toMarkdown, fromMarkdown } = await import('@writeon/markdown')
const { validate, toSafeHTML } = await import('@writeon/server')

// 2. An editor without an element: state, commands, snapshot, subscribe.
const extensions = basic()
const editor = createEditor({ extensions, label: 'Smoke' })
assert.equal(editor.pm.view ?? null, null, 'no view before mount')
const doc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Salom' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Writeon test' }] },
  ],
}
editor.setContent(doc)
assert.equal(editor.isEmpty, false)

let calls = 0
const off = editor.subscribe(() => calls++)
const before = editor.getSnapshot()
assert.equal(editor.getSnapshot(), before, 'snapshot is stable while nothing changes')
assert.equal(editor.can(toggleBold()), true)
assert.equal(editor.run(toggleBold()), true)
assert.equal(editor.run(toggleBold()), true)
assert.equal(calls, 0, 'listeners are batched per microtask')
await Promise.resolve()
assert.equal(calls, 1, 'one batched notification for two changes')
assert.notEqual(editor.getSnapshot(), before, 'a new snapshot after a change')
off()
console.log('✓ createEditor() works without a DOM (commands, snapshot, batched subscribe)')

// 3. Serialisation on the server.
const json = editor.getJSON()
assert.equal(toHTML(json, { extensions }), '<h2>Salom</h2><p>Writeon test</p>')
assert.equal(toSafeHTML(json, { extensions }), '<h2>Salom</h2><p>Writeon test</p>')
assert.equal(validate(json, { extensions }).ok, true)
const crafted = { type: 'doc', content: [{ type: 'script' }, ...json.content] }
const stripped = validate(crafted, { extensions })
assert.equal(stripped.ok && stripped.removed.length, 1, 'strip mode removes the unknown node')
assert.equal(validate(crafted, { extensions, mode: 'strict' }).ok, false, 'strict mode rejects it')
assert.deepEqual(
  fromMarkdown(toMarkdown(json, { extensions }), { extensions }).content,
  json.content,
)
assert.throws(() => fromHTML('<p>x</p>', { extensions }), /fromHTML needs a DOM/)
console.log('✓ toHTML, toSafeHTML, validate and Markdown work in Node; fromHTML asks for a DOM')

editor.destroy()
console.log('✓ destroy()')
