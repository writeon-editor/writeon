// Code comments of the snippets in the page's language.
//
// The snippets (docs/snippets) are written once, in English, and type-checked.
// This script writes a copy per language into docs/snippets/l10n/<lang>/ with
// every comment replaced from docs/snippets/i18n/<lang>.json, a dictionary
// "English comment" → "translation". The uz/ru pages include those copies.
//
// A comment is a run of whole-line `//` comments (joined into one text), a
// trailing `// …`, a JSX `{/* … */}` or an HTML `<!-- … -->` on its own line.
// Comments that show markup (`// <div …>`) are code and stay as they are.
//
//   node scripts/snippets.mjs           write the copies; fail on a missing translation
//   node scripts/snippets.mjs --list    print every comment text (to fill the dictionaries)

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const docs = resolve(import.meta.dirname, '..')
const source = join(docs, 'snippets')
const languages = ['uz', 'ru']
const width = 72
const code = new Set(['.ts', '.tsx', '.vue', '.svelte', '.php'])
// Example sources shown on the pages, built and tested in CI. English pages
// include them from examples/; the copies get these names.
const examples = {
  'svelte-writeon.svelte.ts': '../examples/svelte/src/writeon.svelte.ts',
  'svelte-App.svelte': '../examples/svelte/src/App.svelte',
  'angular-writeon.ts': '../examples/angular/src/app/writeon.ts',
  'angular-app.component.ts': '../examples/angular/src/app/app.component.ts',
}

const files = readdirSync(source).filter((name) => code.has(extname(name)))
const read = (name) =>
  readFileSync(examples[name] ? join(docs, examples[name]) : join(source, name), 'utf8')

/** Split a snippet into lines and comment blocks. */
function parse(text) {
  const lines = text.split('\n')
  const parts = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const whole = line.match(/^(\s*)\/\/ ?(.*)$/)
    if (whole && !whole[2].trimStart().startsWith('<')) {
      const indent = whole[1]
      const texts = [whole[2]]
      while (i + 1 < lines.length) {
        const next = lines[i + 1].match(/^(\s*)\/\/ ?(.*)$/)
        if (!next || next[1] !== indent || next[2].trimStart().startsWith('<')) break
        texts.push(next[2])
        i++
      }
      parts.push({ kind: 'block', indent, text: texts.join(' ') })
      continue
    }
    const jsx = line.match(/^(\s*)\{\/\* (.*) \*\/\}$/)
    if (jsx) {
      parts.push({ kind: 'jsx', indent: jsx[1], text: jsx[2] })
      continue
    }
    const html = line.match(/^(\s*)<!-- (.*) -->$/)
    if (html) {
      parts.push({ kind: 'html', indent: html[1], text: html[2] })
      continue
    }
    // A trailing comment after code (not inside a string or a URL).
    const trailing = line.match(/^(.*\S)\s+\/\/ (.*)$/)
    if (trailing && !/['"`][^'"`]*$/.test(trailing[1])) {
      parts.push({ kind: 'trailing', code: trailing[1], text: trailing[2] })
      continue
    }
    parts.push({ kind: 'line', text: line })
  }
  return parts
}

/** Wrap `text` into `//` lines that fit the width at `indent`. */
function wrap(text, indent) {
  const room = width - indent.length - 3
  const out = []
  let line = ''
  for (const word of text.split(' ')) {
    if (line && line.length + 1 + word.length > room) {
      out.push(line)
      line = word
    } else line = line ? `${line} ${word}` : word
  }
  if (line) out.push(line)
  return out.map((part) => `${indent}// ${part}`)
}

function render(parts, translate) {
  return parts
    .flatMap((part) => {
      if (part.kind === 'line') return [part.text]
      const text = translate(part.text)
      if (part.kind === 'block') return wrap(text, part.indent)
      if (part.kind === 'jsx') return [`${part.indent}{/* ${text} */}`]
      if (part.kind === 'html') return [`${part.indent}<!-- ${text} -->`]
      return [`${part.code} // ${text}`]
    })
    .join('\n')
}

const parsed = new Map(
  [...files, ...Object.keys(examples)].map((name) => [name, parse(read(name))]),
)
const comments = new Set(
  [...parsed.values()].flat().flatMap((part) => (part.kind === 'line' ? [] : [part.text])),
)

if (process.argv.includes('--list')) {
  for (const text of comments) console.log(text)
  process.exit(0)
}

let missing = 0
for (const lang of languages) {
  const dictionary = JSON.parse(readFileSync(join(source, 'i18n', `${lang}.json`), 'utf8'))
  for (const text of comments) {
    if (!(text in dictionary)) {
      console.error(`missing ${lang} translation of a snippet comment: ${JSON.stringify(text)}`)
      missing++
    }
  }
  for (const key of Object.keys(dictionary)) {
    if (!comments.has(key))
      console.warn(`unused ${lang} snippet translation: ${JSON.stringify(key)}`)
  }
  const out = join(source, 'l10n', lang)
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  for (const [name, parts] of parsed) {
    writeFileSync(
      join(out, name),
      render(parts, (text) => dictionary[text] ?? text),
    )
  }
}
if (missing > 0) {
  console.error('Add them to docs/snippets/i18n/<lang>.json.')
  process.exit(1)
}
console.log(`snippet comments: ${comments.size} × ${languages.length} languages`)
