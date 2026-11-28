import type { DocJSON, NodeJSON } from './types'

/**
 * Version of the document format written by this release. It changes only
 * when the library changes how documents are stored; each change ships a
 * migration so documents saved by older versions keep loading.
 */
export const SCHEMA_VERSION = 1

/** Upgrades a document from version `n` to `n + 1`. */
export type Migration = (content: NodeJSON[]) => NodeJSON[]

/** Migrations shipped with the library, keyed by the version they upgrade from. */
const MIGRATIONS: Readonly<Record<number, Migration>> = {}

/**
 * Bring a stored document up to the current `SCHEMA_VERSION`. Documents
 * without a version are treated as version 1. Throws for documents written by
 * a newer version of the library, which this release cannot read safely.
 */
export function migrateDoc(doc: DocJSON): DocJSON {
  return runMigrations(doc, MIGRATIONS, SCHEMA_VERSION)
}

/** @internal Exported for tests. */
export function runMigrations(
  doc: DocJSON,
  migrations: Readonly<Record<number, Migration>>,
  target: number,
): DocJSON {
  const from = doc.schemaVersion ?? 1
  if (!Number.isInteger(from) || from < 1) {
    throw new TypeError(`[mfsv-rte] Invalid schemaVersion: ${String(doc.schemaVersion)}.`)
  }
  if (from > target) {
    throw new RangeError(
      `[mfsv-rte] This document uses format version ${from}, but this release only reads up to ` +
        `version ${target}. Update @mfsv-rte/* to load it.`,
    )
  }
  let content = doc.content
  for (let version = from; version < target; version++) {
    const migration = migrations[version]
    if (!migration) throw new Error(`[mfsv-rte] Missing migration from version ${version}.`)
    content = migration(content)
  }
  return { type: 'doc', schemaVersion: target, content }
}
