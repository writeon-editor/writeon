// size-limit cannot measure a plain CSS file, so check the kit stylesheet here.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

// Kit stylesheet: part A (toolbar, content) ≤ 4 KB plus advanced UI ≤ 1.5 KB.
const budgets = [{ file: 'packages/kit/dist/style.css', limit: 5.5 * 1024 }]

let failed = false
for (const { file, limit } of budgets) {
  const size = gzipSync(readFileSync(file)).length
  const ok = size <= limit
  failed ||= !ok
  console.log(
    `  ${file}\n  Size limit: ${(limit / 1024).toFixed(2)} kB\n  Size:       ${(size / 1024).toFixed(2)} kB gzipped ${ok ? '' : '(over the limit)'}\n`,
  )
}
if (failed) process.exit(1)
