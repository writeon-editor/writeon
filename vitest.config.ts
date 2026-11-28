import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// Point every workspace package import at its TypeScript source, using the
// "@mfsv-rte/source" entries in each package.json "exports". Tests then never
// depend on a previous build, and the map cannot drift from the real exports.
function sourceAliases(): { find: string; replacement: string }[] {
  const aliases: { find: string; replacement: string }[] = []
  const root = resolve(import.meta.dirname, 'packages')
  for (const dir of readdirSync(root)) {
    const pkg = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8')) as {
      name: string
      exports?: Record<string, string | Record<string, string>>
    }
    for (const [subpath, target] of Object.entries(pkg.exports ?? {})) {
      const source = typeof target === 'object' ? target['@mfsv-rte/source'] : undefined
      if (!source) continue
      aliases.push({
        find: subpath === '.' ? pkg.name : `${pkg.name}${subpath.slice(1)}`,
        replacement: join(root, dir, source),
      })
    }
  }
  // Longest first, so "@mfsv-rte/core/presets" wins over "@mfsv-rte/core".
  return aliases.sort((a, b) => b.find.length - a.find.length)
}

export default defineConfig({
  resolve: { alias: sourceAliases() },
  test: {
    include: ['packages/*/src/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
  },
})
