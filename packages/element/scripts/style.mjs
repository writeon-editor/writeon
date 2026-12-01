// dist/style.css = the kit stylesheet + the element's own rules, so one file
// (or one <link>) styles everything.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const kit = readFileSync(require.resolve('@writeon/kit/style.css'), 'utf8')
const own = readFileSync(new URL('../src/element.css', import.meta.url), 'utf8')
writeFileSync(new URL('../dist/style.css', import.meta.url), `${kit}\n${own}`)
