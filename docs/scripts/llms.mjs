// Docs for AI coding assistants, written into the built site after
// `vitepress build` (English only):
//
//   /llms.txt         index of every page with a one-line summary (llmstxt.org)
//   /llms-full.txt    guide + recipes + full API reference in one file
//   /<page>.md        each page as clean Markdown
//
// llms.txt and llms-full.txt are also copied into packages/core, which ships
// them on npm (node_modules/@writeon/core/llms-full.txt).
//
// Clean means: snippet includes (`<<< @/snippets/…`) replaced by the code,
// VitePress containers and Vue components removed, links pointing at the .md
// versions. The build fails if anything VitePress-specific is left over.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, posix, relative, resolve, sep } from 'node:path'

const docs = resolve(import.meta.dirname, '..')
const dist = join(docs, '.vitepress', 'dist')
const pages = JSON.parse(readFileSync(join(docs, '.vitepress', 'pages.json'), 'utf8'))
const brand = JSON.parse(readFileSync(join(docs, '..', 'brand.json'), 'utf8'))

if (!existsSync(dist)) {
  console.error('docs/.vitepress/dist is missing: run `vitepress build` first')
  process.exit(1)
}

const languages = {
  ts: 'ts',
  tsx: 'tsx',
  vue: 'vue',
  svelte: 'svelte',
  php: 'php',
  md: 'md',
  js: 'js',
  mjs: 'js',
  json: 'json',
}

/** The frontmatter `description` of a hand-written page. */
function description(page) {
  const text = readFileSync(join(docs, `${page}.md`), 'utf8')
  const value = text.match(/^---\n[\s\S]*?^description: *(.+)$[\s\S]*?\n---\n/m)?.[1] ?? ''
  return value.replace(/^"(.*)"$/, '$1')
}

/** Markdown of a hand-written page, made plain. `page` is like `guide/kit`. */
function clean(page) {
  let text = readFileSync(join(docs, `${page}.md`), 'utf8')
  text = text.replace(/^---\n[\s\S]*?\n---\n+/, '')
  const out = []
  for (const line of text.split('\n')) {
    const include = line.match(/^<<< @\/(\S+?)(?:\s+\[(.+)\])?\s*$/)
    if (include) {
      const [, file, label] = include
      const code = readFileSync(join(docs, file), 'utf8').trimEnd()
      if (label) out.push(`**${label}**`, '')
      out.push(`\`\`\`${languages[extname(file).slice(1)] ?? ''}`, code, '```', '')
      continue
    }
    const container = line.match(/^:::\s*(\w[\w-]*)?\s*(.*)$/)
    if (container) {
      const [, kind, title] = container
      // Opening a titled container (tip, warning, details) keeps its title.
      if (kind && kind !== 'code-group') out.push(`**${title || kind}:**`)
      continue
    }
    // Vue components on their own line (the live demo).
    if (/^<[A-Z][\w-]*(\s[^>]*)?\/>\s*$/.test(line)) continue
    out.push(line)
  }
  return links(page, out.join('\n'))
    .replace(/ \{#[\w-]+\}$/gm, '') // explicit heading anchors
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Point site links at the .md versions: `./saving` → `/guide/saving.md`. */
function links(page, text) {
  const base = posix.dirname(`/${page}`)
  const toMd = (target) => {
    const [path, hash] = target.split('#')
    if (/^[a-z]+:/.test(path) || path === '' || extname(path) !== '') return target
    const absolute = path.startsWith('/') ? path : posix.join(base, path)
    const file = absolute.endsWith('/') ? `${absolute}index.md` : `${absolute}.md`
    return hash ? `${file}#${hash}` : file
  }
  return text
    .replace(/\]\(([^)\s]+)\)/g, (_, target) => `](${toMd(target)})`)
    .replace(
      /<a href="([^"]+)" target="_self"><code>([^<]+)<\/code><\/a>/g,
      (_, target, label) => `[\`${label}\`](${target})`,
    )
}

/** First prose paragraph of a page (outside code), for the index. */
function summary(markdown) {
  const paragraphs = []
  let fenced = false
  let current = []
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) fenced = !fenced
    if (fenced || line.startsWith('```') || line.trim() === '') {
      if (current.length > 0) paragraphs.push(current.join(' '))
      current = []
    } else current.push(line.trim())
  }
  if (current.length > 0) paragraphs.push(current.join(' '))
  return paragraphs.find((text) => !/^(#|\||>|- |\*\*|<)/.test(text))?.replace(/\s+/g, ' ') ?? ''
}

/** A generated API page. */
const apiPage = (file) => readFileSync(join(docs, file), 'utf8')

const title = (markdown) => markdown.match(/^# (.+)$/m)?.[1] ?? ''

function write(path, text) {
  const file = join(dist, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${text.trimEnd()}\n`)
}

// Hand-written pages, in sidebar order.
const sections = [
  ['Guide', pages.guide.map((slug) => `guide/${slug}`)],
  ['Recipes', pages.recipes.map((slug) => `recipes/${slug}`)],
]
const written = new Map()
for (const [, list] of sections) {
  for (const page of list) {
    const markdown = clean(page)
    written.set(page, markdown)
    write(`${page}.md`, markdown)
  }
}
const packagesPage = clean('api/index')
write('api/index.md', packagesPage)

// The generated API reference (docs/scripts/api.mjs), in its sidebar order.
const sidebar = JSON.parse(readFileSync(join(docs, 'api', 'typedoc-sidebar.json'), 'utf8'))
const apiPages = []
const walk = (items) => {
  for (const item of items) {
    if (item.link) apiPages.push(item.link.replace(/^\//, '').replace(/\.md$/, ''))
    if (item.items) walk(item.items)
  }
}
walk(sidebar)
const apiFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return apiFiles(path)
    return name.endsWith('.md') && name !== 'index.md' ? [relative(docs, path)] : []
  })
for (const file of apiFiles(join(docs, 'api'))) {
  const page = file.split(sep).join('/').replace(/\.md$/, '')
  if (!apiPages.includes(page)) apiPages.push(page)
  write(`${page}.md`, apiPage(file))
}
const modules = sidebar.map((item) => ({
  name: item.text,
  page: item.link.replace(/^\//, '').replace(/\.md$/, ''),
}))

// llms.txt
const site = readFileSync(join(docs, 'index.md'), 'utf8')
const tagline = site.match(/^\s+tagline:\s*(.+)$/m)?.[1] ?? ''
const index = [
  `# ${brand.name}`,
  '',
  '> A framework-agnostic, headless, accessible rich text editor built on ProseMirror.',
  '',
  tagline,
  'Every link below is plain Markdown. Everything in one file: [llms-full.txt](/llms-full.txt).',
  '',
]
for (const [name, list] of sections) {
  index.push(`## ${name}`, '')
  for (const page of list) {
    const markdown = written.get(page)
    index.push(`- [${title(markdown)}](/${page}.md): ${description(page) || summary(markdown)}`)
  }
  index.push('')
}
index.push('## API reference', '', `- [Packages](/api/index.md): ${summary(packagesPage)}`)
for (const { name, page } of modules) {
  const markdown = apiPage(`${page}.md`)
  index.push(`- [${name}](/${page}.md): ${summary(markdown)}`)
}
write('llms.txt', index.join('\n'))

// llms-full.txt: every page, separated, with its address.
const full = [`# ${brand.name}`, '', index[2], '']
const add = (page, markdown) => full.push('---', '', `Source: /${page}.md`, '', markdown.trim(), '')
for (const [, list] of sections) for (const page of list) add(page, written.get(page))
add('api/index', packagesPage)
for (const page of apiPages) add(page, apiPage(`${page}.md`))
write('llms-full.txt', full.join('\n'))

// Nothing VitePress-specific may be left in what assistants read.
const leftovers = [/^<<< /m, /^:::/m, /<LiveEditor/, /target="_self"/, / \{#[\w-]+\}$/m]
const output = readFileSync(join(dist, 'llms-full.txt'), 'utf8')
const found = leftovers.filter((pattern) => pattern.test(output))
if (found.length > 0) {
  console.error(`llms-full.txt still contains VitePress syntax: ${found.join(', ')}`)
  process.exit(1)
}
// Ship both with @writeon/core (a peer of every package), so assistants find
// the docs of the installed version in node_modules, with no site or setup.
const core = resolve(docs, '..', 'packages', 'core')
for (const file of ['llms.txt', 'llms-full.txt']) {
  writeFileSync(join(core, file), readFileSync(join(dist, file)))
}

const size = (Buffer.byteLength(output) / 1024).toFixed(0)
console.log(
  `llms.txt, llms-full.txt (${size} KB) and ${written.size + apiPages.length + 1} .md pages`,
)
