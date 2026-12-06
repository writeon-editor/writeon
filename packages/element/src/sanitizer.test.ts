/// <reference types="node" />
// @vitest-environment jsdom

// The PHP sanitizer configuration on the <writeon-editor> page
// (docs/snippets/sanitizer.php) and its video addition (sanitizer-video.php),
// run for real with symfony/html-sanitizer:
// it must keep everything the editor produces and remove what an attacker
// could send instead. Needs php and composer (GitHub's Ubuntu runners have
// both).
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { advancedSchema } from '@writeon/advanced/schema'
import { video } from '@writeon/advanced/video'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { beforeAll, describe, expect, it } from 'vitest'
import { everything } from './everything.fixture'

const extensions = [...basic(), advancedSchema()]
const repo = resolve(import.meta.dirname, '..', '..', '..')
const snippet = join(repo, 'docs', 'snippets', 'sanitizer.php')
const videoSnippet = join(repo, 'docs', 'snippets', 'sanitizer-video.php')
const work = join(repo, 'node_modules', '.cache', 'writeon-sanitizer')
const has = (command: string) => spawnSync(command, ['--version']).status === 0
const available = has('php') && has('composer')

function sanitize(html: string, script = 'run.php'): string {
  const result = spawnSync('php', [join(work, script)], { input: html, encoding: 'utf8' })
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
      writeFileSync(
        join(work, 'run-video.php'),
        `<?php\nrequire __DIR__ . '/vendor/autoload.php';\nrequire ${JSON.stringify(snippet)};\nrequire ${JSON.stringify(videoSnippet)};\necho writeon_video_sanitizer()->sanitize(stream_get_contents(STDIN));\n`,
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

    describe('with videos (sanitizer-video.php)', () => {
      const withVideo = [...extensions, video()]
      const videos = {
        type: 'doc',
        schemaVersion: everything.schemaVersion,
        content: [
          {
            type: 'video',
            attrs: { provider: 'youtube', id: 'dQw4w9WgXcQ', title: 'Launch', start: 30 },
          },
          {
            type: 'video',
            attrs: { provider: 'youtube', id: 'dQw4w9WgXcQ', title: null, start: null },
          },
          {
            type: 'video',
            attrs: { provider: 'vimeo', id: '76979871/abcdef1234', title: 'Intro', start: 65 },
          },
          { type: 'video', attrs: { provider: 'vimeo', id: '76979871', title: null, start: null } },
          { type: 'paragraph', content: [{ type: 'text', text: 'after' }] },
        ],
      } as typeof everything

      it('keeps the videos video() produces, and everything else', () => {
        for (const doc of [videos, everything]) {
          const clean = sanitize(toHTML(doc, { extensions: withVideo }), 'run-video.php')
          expect(fromHTML(clean, { extensions: withVideo })).toEqual(doc)
        }
      })

      it('keeps players only at the providers, with its own sandbox', () => {
        const attack = [
          '<iframe src="https://evil.example/embed/x"></iframe>',
          '<iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ/../../x"></iframe>',
          '<iframe src="https://www.youtube-nocookie.com.evil.example/embed/dQw4w9WgXcQ"></iframe>',
          '<iframe src="javascript:alert(1)"></iframe>',
          '<iframe srcdoc="<script>alert(2)</script>"></iframe>',
          '<iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" sandbox="allow-top-navigation" onload="alert(3)" allow="camera"></iframe>',
        ].join('')
        const clean = sanitize(attack, 'run-video.php').toLowerCase()
        for (const bad of [
          'evil.example',
          '../',
          'javascript:',
          'srcdoc',
          'alert',
          'allow-top-navigation',
          'camera',
        ]) {
          expect(clean).not.toContain(bad)
        }
        expect(clean).toContain(
          '<iframe src="https://www.youtube-nocookie.com/embed/dqw4w9wgxcq" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"',
        )
      })
    })
  },
)
