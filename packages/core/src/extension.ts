import { baseKeymap } from 'prosemirror-commands'
import { inputRules } from 'prosemirror-inputrules'
import { keymap } from 'prosemirror-keymap'
import { type MarkSpec, type NodeSpec, Schema } from 'prosemirror-model'
import type { Plugin } from 'prosemirror-state'
import { clearFormatting } from './commands'
import type { Extension, ExtensionContext, ExtensionSpec } from './types'

const DEFAULT_PRIORITY = 100

/**
 * Define an extension. The factory receives the options the user passes and
 * returns what the extension contributes.
 *
 * @example
 * ```ts
 * export const highlight = defineExtension((options: { color?: string } = {}) => ({
 *   name: 'highlight',
 *   marks: { highlight: { parseDOM: [{ tag: 'mark' }], toDOM: () => ['mark', 0] } },
 * }))
 *
 * createEditor({ extensions: [...basic(), highlight({ color: 'yellow' })], label: 'Text' })
 * ```
 */
export function defineExtension<Args extends unknown[]>(
  factory: (...args: Args) => ExtensionSpec,
): (...args: Args) => Extension {
  return (...args: Args): Extension => {
    const spec = factory(...args)
    return { name: spec.name, spec }
  }
}

/** Nodes every document needs. Always present, before any other extension. */
const coreExtension: Extension = defineExtension(() => ({
  name: 'core',
  priority: -Infinity,
  nodes: {
    doc: { content: 'block+' },
    paragraph: {
      content: 'inline*',
      group: 'block',
      parseDOM: [{ tag: 'p' }],
      toDOM: () => ['p', 0],
    },
    text: { group: 'inline' },
  },
  keymap: () => ({ ...baseKeymap, 'Mod-\\': clearFormatting() }),
}))()

export interface ResolvedExtensions {
  schema: Schema
  plugins: Plugin[]
}

/**
 * Build the ProseMirror schema for a list of extensions, exactly as
 * `createEditor()` would. Use it on the server to validate or render documents
 * with the same configuration as the client. Throws on duplicate names,
 * missing requirements or conflicting node/mark names.
 */
export function createSchema(extensions: readonly Extension[]): Schema {
  return buildSchema([coreExtension, ...extensions])
}

/** Validate extensions, build the schema and collect plugins. */
export function resolveExtensions(extensions: readonly Extension[]): ResolvedExtensions {
  const all = [coreExtension, ...extensions]
  const schema = buildSchema(all)
  return { schema, plugins: collectPlugins(all, schema) }
}

// One set of plugin instances per extension and schema, so rebuilding the
// plugin list (editor.enable) keeps existing plugins and their state.
const pluginCache = new WeakMap<Extension, { schema: Schema; plugins: Plugin[] }>()

/** @internal Plugins for extensions whose nodes and marks are already in `schema`, in priority order. */
export function collectPlugins(extensions: readonly Extension[], schema: Schema): Plugin[] {
  const all = extensions[0] === coreExtension ? extensions : [coreExtension, ...extensions]
  const ctx: ExtensionContext = { schema }

  // Higher priority first; equal priority keeps the given order (sort is stable).
  const ordered = [...all].sort(
    (a, b) => (b.spec.priority ?? DEFAULT_PRIORITY) - (a.spec.priority ?? DEFAULT_PRIORITY),
  )

  const plugins: Plugin[] = []
  const rules = ordered.flatMap((ext) => ext.spec.inputRules?.(ctx) ?? [])
  if (rules.length > 0) plugins.push(inputRules({ rules }))
  for (const ext of ordered) {
    let cached = pluginCache.get(ext)
    if (!cached || cached.schema !== schema) {
      const own: Plugin[] = []
      const bindings = ext.spec.keymap?.(ctx)
      if (bindings) own.push(keymap(bindings))
      own.push(...(ext.spec.plugins?.(ctx) ?? []))
      cached = { schema, plugins: own }
      pluginCache.set(ext, cached)
    }
    plugins.push(...cached.plugins)
  }
  return plugins
}

function buildSchema(all: readonly Extension[]): Schema {
  const names = new Set<string>()
  for (const ext of all) {
    if (names.has(ext.name)) {
      throw new Error(
        `[mfsv-rte] Duplicate extension "${ext.name}". Each extension can be added once. ` +
          'Presets already include their extensions: configure it through the preset ' +
          `(e.g. basic({ ${ext.name}: { … } }) or basic({ ${ext.name}: false })) instead of adding it again.`,
      )
    }
    names.add(ext.name)
  }
  for (const ext of all) {
    const missing = (ext.spec.requires ?? []).filter((name) => !names.has(name))
    if (missing.length > 0) {
      throw new Error(
        `[mfsv-rte] Extension "${ext.name}" requires ${missing.map((n) => `"${n}"`).join(', ')}, which is not added. ` +
          'Add it to the same extensions array.',
      )
    }
  }

  // Schema order follows the order extensions were given (core first), so the
  // first block node (paragraph) stays the default block.
  const nodes: Record<string, NodeSpec> = {}
  const marks: Record<string, MarkSpec> = {}
  const owner = new Map<string, string>()
  const claim = (kind: string, key: string, ext: string): void => {
    const id = `${kind}:${key}`
    const prev = owner.get(id)
    if (prev !== undefined) {
      throw new Error(`[mfsv-rte] ${kind} "${key}" is defined by both "${prev}" and "${ext}".`)
    }
    owner.set(id, ext)
  }
  for (const ext of all) {
    for (const [key, spec] of Object.entries(ext.spec.nodes ?? {})) {
      claim('Node', key, ext.name)
      nodes[key] = spec
    }
    for (const [key, spec] of Object.entries(ext.spec.marks ?? {})) {
      claim('Mark', key, ext.name)
      marks[key] = spec
    }
  }
  return new Schema({ nodes, marks })
}
