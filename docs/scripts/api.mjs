// Generates the API reference (docs/api/<package>/…) from the packages' JSDoc
// with TypeDoc. Entry points are the public subpaths in each package.json
// `exports`, so the reference shows exactly what users can import.
//
//   node scripts/api.mjs           generate (run before `vitepress dev/build`)
//   node scripts/api.mjs --check   fail on any TypeDoc warning (used by `check`)
//
// The output is not committed (see .gitignore); docs/api/index.md is.

import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { Application, LogLevel } from 'typedoc'

const docs = resolve(import.meta.dirname, '..')
const packages = resolve(docs, '..', 'packages')
const out = join(docs, 'api')
const check = process.argv.includes('--check')

const entryPoints = []
const names = []
for (const name of readdirSync(packages).sort()) {
  const file = join(packages, name, 'package.json')
  const pkg = JSON.parse(readFileSync(file, 'utf8'))
  names.push(pkg.name)
  for (const target of Object.values(pkg.exports ?? {})) {
    const source = typeof target === 'object' ? target['@mfsv-rte/source'] : undefined
    if (source?.endsWith('.ts')) entryPoints.push(join(dirname(file), source))
  }
}

// Clear the previous output but keep the hand-written packages page.
for (const entry of readdirSync(out)) {
  if (entry !== 'index.md') rmSync(join(out, entry), { recursive: true, force: true })
}

const app = await Application.bootstrapWithPlugins({
  entryPoints,
  name: 'API reference',
  // No "Defined in" source links while the repository is private: they would
  // lead nowhere. Turn back on (with gitRevision: 'main') when it is public.
  disableSources: true,
  entryPointStrategy: 'resolve',
  tsconfig: join(docs, 'tsconfig.api.json'),
  plugin: ['typedoc-plugin-markdown', 'typedoc-vitepress-theme'],
  out,
  cleanOutputDir: false,
  // Our own docs/api/index.md is the entry page; TypeDoc's goes beside it.
  entryFileName: 'reference.md',
  readme: 'none',
  excludeScopesInPaths: true,
  excludePrivate: true,
  excludeInternal: true,
  excludeExternals: true,
  sort: ['kind', 'alphabetical'],
  hideBreadcrumbs: true,
  hidePageHeader: true,
  useCodeBlocks: true,
  expandObjects: true,
  parametersFormat: 'table',
  interfacePropertiesFormat: 'table',
  typeAliasPropertiesFormat: 'table',
  enumMembersFormat: 'table',
  sidebar: { autoConfiguration: true, format: 'vitepress', pretty: true, collapsed: true },
  docsRoot: docs,
  validation: { notExported: true, invalidLink: true, rewrittenLink: true, notDocumented: check },
  // Without this TypeDoc only requires docs in the current package (docs/).
  packagesRequiringDocumentation: names,
  treatWarningsAsErrors: check,
  logLevel: LogLevel.Info,
})

const project = await app.convert()
if (!project) process.exit(1)
app.validate(project)
// treatWarningsAsErrors is only applied by TypeDoc's CLI, so check here.
if (app.logger.hasErrors() || (check && app.logger.hasWarnings())) process.exit(1)
await app.generateOutputs(project)
if (app.logger.hasErrors()) process.exit(1)
