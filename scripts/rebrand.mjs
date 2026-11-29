// The project's name lives in brand.json. This script applies it everywhere
// a name cannot be read at run time: npm scope (@slug/…) and import paths,
// error prefixes ([slug]), slugs (slug-theme…), repository links and the
// display name in prose.
//
// To rename: move the current name (with its repository and docs URL) into
// "previous" in brand.json, set the new one, then:
//   node scripts/rebrand.mjs           rewrite the files, then `pnpm install`
//   node scripts/rebrand.mjs --check   fail if a previous name is left (part of `check`)

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const brand = JSON.parse(readFileSync(join(root, 'brand.json'), 'utf8'))
const check = process.argv.includes('--check')
const SKIP = new Set(['brand.json', 'pnpm-lock.yaml'])
const TEXT = /\.(m?[jt]sx?|vue|json|md|css|html|ya?ml|txt)$/

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

/** Replacements from one previous brand to the current one, most specific first. */
function rules(old) {
  const slug = escape(old.slug)
  return [
    // Repository links and the docs site.
    [new RegExp(`github\\.com/${escape(old.repository)}`, 'g'), `github.com/${brand.repository}`],
    ...(old.docs ? [[new RegExp(escape(old.docs), 'g'), brand.docs]] : []),
    // npm scope, also written inside regular expressions (@slug\/).
    [new RegExp(`@${slug}(\\\\?/)`, 'g'), `@${brand.slug}$1`],
    // Error prefixes, also inside regular expressions (\[slug\]).
    [new RegExp(`(\\\\?\\[)${slug}(\\\\?\\])`, 'g'), `$1${brand.slug}$2`],
    // Slugs in identifiers and keys: slug-theme, slug-monorepo.
    [new RegExp(`\\b${slug}-(?=[a-z0-9])`, 'g'), `${brand.slug}-`],
    // What is left is the display name in prose and titles.
    [new RegExp(`\\b${slug}\\b`, 'g'), brand.name],
  ]
}

// Changelogs describe history ("were @old/*"): neither rewritten nor checked.
const HISTORY = /(^|\/)(CHANGELOG\.md$|\.changeset\/)/

const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter((file) => file && TEXT.test(file) && !SKIP.has(file) && !HISTORY.test(file))

let changed = 0
const left = []
for (const file of files) {
  const path = join(root, file)
  const before = readFileSync(path, 'utf8')
  if (check) {
    for (const old of brand.previous ?? []) {
      if (new RegExp(`\\b${escape(old.slug)}\\b`).test(before)) left.push(`${file}: "${old.slug}"`)
    }
    continue
  }
  let after = before
  for (const old of brand.previous ?? []) {
    for (const [pattern, replacement] of rules(old)) after = after.replace(pattern, replacement)
  }
  if (after !== before) {
    writeFileSync(path, after)
    changed++
  }
}

if (check) {
  if (left.length > 0) {
    console.error(
      `A previous name is still used (run node scripts/rebrand.mjs):\n${left.join('\n')}`,
    )
    process.exit(1)
  }
  console.log(`brand: ${brand.name} (@${brand.slug})`)
} else {
  console.log(`rebranded ${changed} files to ${brand.name} (@${brand.slug}); now run pnpm install`)
}
