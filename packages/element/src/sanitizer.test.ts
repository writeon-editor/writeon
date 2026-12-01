/// <reference types="node" />
// @vitest-environment jsdom

// The PHP sanitizer configuration on the <writeon-editor> page
// (docs/snippets/sanitizer.php), run for real with symfony/html-sanitizer:
// it must keep everything the editor produces and remove what an attacker
// could send instead. Needs php and composer (GitHub's Ubuntu runners have
// both).
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { advancedSchema } from '@writeon/advanced/schema'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { beforeAll, describe, expect, it } from 'vitest'
import { everything } from './everything.fixture'

const extensions = [...basic(), advancedSchema()]
const repo = resolve(import.meta.dirname, '..', '..', '..')
const snippet = join(repo, 'docs', 'snippets', 'sanitizer.php')
const work = join(repo, 'node_modules', '.cache', 'writeon-sanitizer')
const has = (command: string) => spawnSync(command, ['--version']).status === 0
const available = has('php') && has('composer')

function sanitize(html: string): string {
  const result = spawnSync('php', [join(work, 'run.php')], { input: html, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(result.stderr || result.stdout)
  return result.stdout
}

// Locally it is skipped without PHP; in CI it must run.
describe.skipIf(!available && !process.env.CI)(
  'PHP sanitizer config (symfony/html-sanitizer)',
  () => {
    beforeAll(() => {
      if (!existsSync(join(work, 'vendor', 'autoload.php'))) {
        mkdirSync(work, { recursive: true })
        const install = spawnSync(
          'composer',
          ['require', 'symfony/html-sanitizer:^7.4', '--no-interaction', '--quiet'],
          { cwd: work, encoding: 'utf8' },
        )
        if (install.status !== 0) throw new Error(install.stderr)
      }
      writeFileSync(
        join(work, 'run.php'),
        `<?php\nrequire __DIR__ . '/vendor/autoload.php';\nrequire ${JSON.stringify(snippet)};\necho writeon_sanitizer()->sanitize(stream_get_contents(STDIN));\n`,
      )
    }, 180_000)

    it('keeps everything the editor produces', () => {
      const html = toHTML(everything, { extensions })
      const clean = sanitize(html)
      expect(fromHTML(clean, { extensions })).toEqual(everything)
    })

    it('removes what an attacker could send', () => {
      const attack = [
        '<script>alert(1)</script>',
        '<img src="x" onerror="alert(2)">',
        '<a href="javascript:alert(3)">x</a>',
        '<p style="background:url(evil)" onclick="alert(4)">p</p>',
        '<iframe src="https://evil.example"></iframe>',
        '<form action="https://evil.example"><input name="password"></form>',
        '<svg><script>alert(5)</script></svg>',
        '<img src="data:image/svg+xml;base64,PHN2Zz4=">',
      ].join('')
      const clean = sanitize(attack).toLowerCase()
      for (const bad of [
        '<script',
        'onerror',
        'onclick',
        'javascript:',
        'style=',
        '<iframe',
        '<form',
        '<input',
        '<svg',
        'data:image',
      ]) {
        expect(clean).not.toContain(bad)
      }
      expect(clean).toContain('<p>p</p>')
    })
  },
)
