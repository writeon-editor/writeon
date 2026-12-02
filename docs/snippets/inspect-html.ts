import { advancedSchema } from '@writeon/advanced/schema'
import type { DocJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { type DroppedHTML, inspectHTML } from '@writeon/html'
import { parseHTML } from 'linkedom'

// The extensions you will give the editor.
const extensions = [...basic(), advancedSchema()]
const { document } = parseHTML(
  '<!doctype html><html><body></body></html>',
)

interface Row {
  id: number
  body: string
}
declare const rows: Row[]
declare function saveJSON(id: number, doc: DocJSON): Promise<void>

// What would be lost, over every stored value.
const total = new Map<string, DroppedHTML & { rows: number[] }>()
for (const row of rows) {
  const { dropped } = inspectHTML(row.body, { extensions, document })
  for (const item of dropped) {
    const key = `${item.kind} ${item.name} ${item.textKept ?? ''}`
    const entry = total.get(key) ?? { ...item, count: 0, rows: [] }
    entry.count += item.count
    entry.rows.push(row.id)
    total.set(key, entry)
  }
}
console.table([...total.values()].sort((a, b) => b.count - a.count))

// Once the list holds only what you accept to lose: store JSON.
for (const row of rows) {
  const { doc } = inspectHTML(row.body, { extensions, document })
  await saveJSON(row.id, doc)
}
