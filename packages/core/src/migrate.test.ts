import { describe, expect, it } from 'vitest'
import { migrateDoc, runMigrations, SCHEMA_VERSION } from './migrate'
import type { DocJSON } from './types'

const doc = (schemaVersion: number): DocJSON => ({
  type: 'doc',
  schemaVersion,
  content: [{ type: 'paragraph' }],
})

describe('migrations', () => {
  it('leaves current documents alone', () => {
    expect(migrateDoc(doc(SCHEMA_VERSION))).toEqual(doc(SCHEMA_VERSION))
  })

  it('treats a missing version as version 1', () => {
    const { schemaVersion: _, ...noVersion } = doc(1)
    expect(migrateDoc(noVersion as DocJSON).schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('applies each step in order', () => {
    const result = runMigrations(
      doc(1),
      {
        1: (content) => content.map((n) => ({ ...n, type: `${n.type}-v2` })),
        2: (content) => content.map((n) => ({ ...n, type: `${n.type}-v3` })),
      },
      3,
    )
    expect(result).toEqual({
      type: 'doc',
      schemaVersion: 3,
      content: [{ type: 'paragraph-v2-v3' }],
    })
  })

  it('refuses documents from a newer release', () => {
    expect(() => migrateDoc(doc(SCHEMA_VERSION + 1))).toThrow(/Update @mfsv-rte/)
  })

  it('refuses invalid versions and missing steps', () => {
    expect(() => migrateDoc(doc(0))).toThrow(/Invalid schemaVersion/)
    expect(() => runMigrations(doc(1), {}, 2)).toThrow(/Missing migration from version 1/)
  })
})
