// The Releases page: every change of every version, from the packages'
// CHANGELOG.md files (written by changesets), in one list per version.
//
// Generated before each docs build (like the API reference), so it never
// drifts from the changelogs and needs no step in the Version PR:
//
//   node scripts/releases.mjs   write docs/releases.md, docs/uz/…, docs/ru/…
//
// One changeset appears in the changelog of every package it bumps; entries
// are merged by their commit hash. Dependency bumps are left out. Dates come
// from the git tags (@writeon/<package>@<version>) when they are there.

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const docs = resolve(import.meta.dirname, '..')
const packages = resolve(docs, '..', 'packages')
const repo = 'https://github.com/writeon-editor/writeon'

const text = {
  en: {
    title: 'Releases',
    description:
      'Every change in every Writeon version: breaking changes, new features, fixes and deprecations.',
    intro:
      'Every change in every version, from the changelogs of the `@writeon/*` packages. For the highlights with examples, see [What’s new](./guide/whats-new); for what a version may change, see [Stability](./guide/stability).',
    fixed:
      'From 1.0, all `@writeon/*` packages are released together with one version number. Before that, each package had its own.',
    zero: 'In 0.x a minor version could also break the API; its entry says how to update.',
    english: '',
    breaking: 'Breaking changes',
    new: 'New',
    fixes: 'Fixes',
    deprecated: 'Deprecated',
    changes: 'Changes',
    packages: 'Packages',
    byPackage: 'Before 1.0, by package: each had its own version.',
  },
  uz: {
    title: 'Relizlar',
    description:
      "Writeon'ning har bir versiyasidagi o'zgarishlar: buzuvchi o'zgarishlar, yangi imkoniyatlar, tuzatishlar va eskirganlar.",
    intro:
      "`@writeon/*` paketlari changelog'laridan olingan har bir versiyadagi har bir o'zgarish. Misollar bilan asosiylari uchun [Nima yangi](./guide/whats-new), versiya nimani o'zgartira olishi uchun [Barqarorlik](./guide/stability) sahifasiga qarang.",
    fixed:
      "1.0'dan boshlab barcha `@writeon/*` paketlari birga, bitta versiya raqami bilan chiqadi. Undan oldin har bir paketning o'z versiyasi bo'lgan.",
    zero: "0.x'da minor versiya ham API'ni buzishi mumkin edi; uning yozuvida qanday yangilash kerakligi aytilgan.",
    english: "O'zgarishlar matni ingliz tilida.",
    breaking: "Buzuvchi o'zgarishlar",
    new: 'Yangi',
    fixes: 'Tuzatishlar',
    deprecated: 'Eskirgan',
    changes: "O'zgarishlar",
    packages: 'Paketlar',
    byPackage: "1.0'dan oldin, paketlar bo'yicha: har birining o'z versiyasi bo'lgan.",
  },
  ru: {
    title: 'Релизы',
    description:
      'Все изменения в каждой версии Writeon: ломающие изменения, новые возможности, исправления и устаревшие API.',
    intro:
      'Все изменения в каждой версии, из changelog пакетов `@writeon/*`. Главное с примерами — в разделе [Что нового](./guide/whats-new); что может менять версия — на странице [Стабильность](./guide/stability).',
    fixed:
      'С 1.0 все пакеты `@writeon/*` выходят вместе, с одним номером версии. До этого у каждого пакета была своя.',
    zero: 'В 0.x минорная версия тоже могла сломать API; в её записи сказано, как обновиться.',
    english: 'Тексты изменений на английском.',
    breaking: 'Ломающие изменения',
    new: 'Новое',
    fixes: 'Исправления',
    deprecated: 'Устаревшее',
    changes: 'Изменения',
    packages: 'Пакеты',
    byPackage: 'До 1.0, по пакетам: у каждого была своя версия.',
  },
}

/** Every entry of every changelog, merged per version. */
export function readChangelogs(dir = packages) {
  const versions = new Map()
  for (const name of readdirSync(dir).sort()) {
    const file = join(dir, name, 'CHANGELOG.md')
    if (!existsSync(file)) continue
    let pkg = name
    let version
    let kind
    let entry
    const finish = () => {
      if (entry && version && kind) add(versions, version, kind, pkg, entry.join('\n'))
      entry = undefined
    }
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (line.startsWith('# ')) {
        pkg = line.slice(2).trim().replace('@writeon/', '')
      } else if (line.startsWith('## ')) {
        finish()
        version = line.slice(3).trim()
        kind = undefined
      } else if (line.startsWith('### ')) {
        finish()
        kind = line.slice(4).trim().split(' ')[0].toLowerCase() // major | minor | patch
      } else if (line.startsWith('- ')) {
        finish()
        entry = [line.slice(2)]
      } else if (entry && (line.startsWith('  ') || line.trim() === '')) {
        entry.push(line.startsWith('  ') ? line.slice(2) : '')
      }
    }
    finish()
  }
  return versions
}

function add(versions, version, kind, pkg, raw) {
  const body = raw.trimEnd()
  // A dependency bump, not a change of this package.
  if (/^Updated dependencies/.test(body) || /^@writeon\/[\w-]+@\S+$/.test(body.split('\n')[0]))
    return
  const match = /^([0-9a-f]{7,40}): ([\s\S]*)$/.exec(body)
  const hash = match?.[1]
  const textOf = (match?.[2] ?? body).trim()
  // Before 1.0 each package had its own version: keep them apart.
  const key0 = version.startsWith('0.') ? `${pkg}@${version}` : version
  let release = versions.get(key0)
  if (!release) versions.set(key0, (release = { version, entries: new Map(), packages: new Set() }))
  release.packages.add(pkg)
  const key = hash ?? textOf
  const existing = release.entries.get(key)
  if (existing) existing.packages.add(pkg)
  else release.entries.set(key, { hash, kind, text: textOf, packages: new Set([pkg]) })
}

/** Semver order, newest first; a prerelease comes before its release. */
export function compareVersions(a, b) {
  const parse = (v) => {
    const [core, pre] = v.split('-')
    return { nums: core.split('.').map(Number), pre }
  }
  const x = parse(a)
  const y = parse(b)
  for (let i = 0; i < 3; i++) if (x.nums[i] !== y.nums[i]) return y.nums[i] - x.nums[i]
  if (x.pre === y.pre) return 0
  if (!x.pre) return -1
  if (!y.pre) return 1
  const [xs, xn] = x.pre.split('.')
  const [ys, yn] = y.pre.split('.')
  return xs === ys ? Number(yn) - Number(xn) : xs < ys ? 1 : -1
}

function section(out, t, release, heading, level, showPackages = true) {
  const order = ['breaking', 'deprecated', 'new', 'changes', 'fixes']
  const groups = new Map()
  for (const entry of release.entries.values()) {
    const category = categoryOf(release.version, entry)
    groups.set(category, [...(groups.get(category) ?? []), entry])
  }
  if (groups.size === 0) return
  const date = dateOf(release.version, release.packages)
  out.push('', `${heading}${date ? ` <small>${date}</small>` : ''}`)
  for (const category of order) {
    const entries = groups.get(category)
    if (!entries) continue
    out.push('', `${level} ${t[category]}`, '')
    for (const entry of entries) {
      const pkgs = [...entry.packages]
        .sort()
        .map((p) => `\`${p}\``)
        .join(', ')
      const link = entry.hash ? `[${entry.hash}](${repo}/commit/${entry.hash})` : ''
      const note = [showPackages ? `${t.packages}: ${pkgs}` : '', link].filter(Boolean).join(' · ')
      // A changeset written as a list gives one item per line of the list.
      const items = /^- /.test(entry.text)
        ? entry.text.split(/\n(?=- )/).map((item) => item.replace(/^- /, ''))
        : [entry.text]
      items.forEach((item, i) => {
        const lines = item.trimEnd().split('\n')
        out.push(`- ${lines[0]}`)
        for (const line of lines.slice(1)) out.push(line ? `  ${line}` : '')
        if (i === items.length - 1 && note) out.push(`  <br><small>${note}</small>`)
      })
    }
  }
}

/** Which list an entry goes in. */
export function categoryOf(version, entry) {
  if (/^\**Deprecated\b/.test(entry.text)) return 'deprecated'
  const zero = version.startsWith('0.')
  if (entry.kind === 'major') return 'breaking'
  if (entry.kind === 'minor') return zero ? 'changes' : 'new'
  return 'fixes'
}

function dateOf(version, pkgs) {
  const dates = []
  for (const pkg of pkgs) {
    try {
      const out = execFileSync('git', ['log', '-1', '--format=%cs', `@writeon/${pkg}@${version}`], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim()
      if (out) dates.push(out)
    } catch {
      // No tag (a shallow checkout): no date.
    }
  }
  return dates.sort()[0]
}

export function render(lang, versions) {
  const t = text[lang]
  const out = [
    '---',
    `description: "${t.description}"`,
    '---',
    '',
    '<!-- Generated by docs/scripts/releases.mjs from packages/*/CHANGELOG.md. Do not edit. -->',
    '',
    `# ${t.title}`,
    '',
    t.intro,
    '',
    `- ${t.fixed}`,
    `- ${t.zero}`,
    ...(t.english ? [`- ${t.english}`] : []),
    '',
    '::: v-pre',
  ]
  const keys = [...versions.keys()]
  const current = keys.filter((k) => !k.includes('@')).sort(compareVersions)
  const zero = keys
    .filter((k) => k.includes('@'))
    .sort((a, b) => {
      const [pa, va] = a.split('@')
      const [pb, vb] = b.split('@')
      return pa === pb ? compareVersions(va, vb) : pa < pb ? -1 : 1
    })
  for (const key of current) section(out, t, versions.get(key), `## ${key}`, '###')
  if (zero.length) {
    out.push('', '## 0.x', '', t.byPackage)
    for (const key of zero) {
      const [pkg, version] = key.split('@')
      section(out, t, versions.get(key), `### @writeon/${pkg} ${version}`, '####', false)
    }
  }
  out.push('', ':::', '')
  return out.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const versions = readChangelogs()
  writeFileSync(join(docs, 'releases.md'), render('en', versions))
  writeFileSync(join(docs, 'uz', 'releases.md'), render('uz', versions))
  writeFileSync(join(docs, 'ru', 'releases.md'), render('ru', versions))
  console.log(`releases: ${versions.size} versions`)
}
