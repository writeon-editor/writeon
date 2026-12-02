// Keeps the docs translations (docs/uz, docs/ru) in step with the English pages.
//
// Every translated page records, in its frontmatter, a hash of the English
// page it was translated from (`source: 1a2b3c4d`). When the English page
// changes, the hashes differ and this script reports the translation as
// outdated. That is a warning, not a failure: English can ship first.
// A missing translation is a failure.
//
//   node scripts/docs-i18n.mjs                 report
//   node scripts/docs-i18n.mjs --stamp FILE…   record the current English hash
//                                              in these translated pages
//                                              (after updating them)
//   node scripts/docs-i18n.mjs --stamp-all     stamp every translated page

import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

const root = resolve(import.meta.dirname, '..', 'docs')
const languages = ['uz', 'ru']
const skip = new Set(['.vitepress', 'snippets', 'node_modules', 'public', ...languages])

/** English pages, relative to docs/, with forward slashes. */
function englishPages(dir = root) {
  const pages = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      if (!skip.has(name)) pages.push(...englishPages(path))
    } else if (name.endsWith('.md')) {
      const page = relative(root, path).split(sep).join('/')
      // The generated API reference (api/*/…) is English only; the Releases
      // page is generated in every language (docs/scripts/releases.mjs).
      if (page === 'releases.md') continue
      if (!page.startsWith('api/') || page === 'api/index.md') pages.push(page)
    }
  }
  return pages.sort()
}

const hash = (page) =>
  createHash('sha256')
    .update(readFileSync(join(root, page), 'utf8'))
    .digest('hex')
    .slice(0, 8)

const frontmatter = /^---\n([\s\S]*?)\n---\n/

function recorded(text) {
  return text.match(frontmatter)?.[1].match(/^source: *(\w+)$/m)?.[1] ?? null
}

function stamp(text, value) {
  const found = text.match(frontmatter)
  if (!found) return `---\nsource: ${value}\n---\n\n${text}`
  const body = /^source: *\w+$/m.test(found[1])
    ? found[1].replace(/^source: *\w+$/m, `source: ${value}`)
    : `${found[1]}\nsource: ${value}`
  return `---\n${body}\n---\n${text.slice(found[0].length)}`
}

const pages = englishPages()
const args = process.argv.slice(2)

if (args[0] === '--stamp' || args[0] === '--stamp-all') {
  const targets =
    args[0] === '--stamp-all'
      ? languages.flatMap((lang) => pages.map((page) => `${lang}/${page}`))
      : args.slice(1).map((file) => relative(root, resolve(file)).split(sep).join('/'))
  for (const target of targets) {
    const [lang, ...rest] = target.split('/')
    const page = rest.join('/')
    if (!languages.includes(lang) || !pages.includes(page)) {
      console.error(`not a translated page: ${target}`)
      process.exit(1)
    }
    const file = join(root, target)
    writeFileSync(file, stamp(readFileSync(file, 'utf8'), hash(page)))
    console.log(`stamped ${target}`)
  }
  process.exit(0)
}

let missing = 0
let outdated = 0
for (const lang of languages) {
  for (const page of pages) {
    const file = join(root, lang, page)
    if (!existsSync(file)) {
      console.error(`missing translation: docs/${lang}/${page}`)
      missing++
      continue
    }
    if (recorded(readFileSync(file, 'utf8')) !== hash(page)) {
      console.warn(`outdated translation: docs/${lang}/${page} (docs/${page} changed)`)
      outdated++
    }
  }
}
if (outdated > 0)
  console.warn(
    `${outdated} translation(s) behind English. Update them, then: node scripts/docs-i18n.mjs --stamp <files>`,
  )
if (missing > 0) process.exit(1)
console.log(`docs translations: ${pages.length} pages × ${languages.length} languages checked`)
