import { baseKeymap } from 'prosemirror-commands'
import { inputRules } from 'prosemirror-inputrules'
import { keymap } from 'prosemirror-keymap'
import {
  type DOMOutputSpec,
  type MarkSpec,
  type NodeSpec,
  type Node as PMNode,
  Schema,
  type TagParseRule,
} from 'prosemirror-model'
import type { Plugin } from 'prosemirror-state'
import { clearFormatting } from './commands'
import type { Extension, ExtensionContext, ExtensionSpec, NodeAttribute } from './types'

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
// plugin list (editor.extend) keeps existing plugins and their state.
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
        `[writeon] Duplicate extension "${ext.name}". Each extension can be added once. ` +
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
        `[writeon] Extension "${ext.name}" requires ${missing.map((n) => `"${n}"`).join(', ')}, which is not added. ` +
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
      throw new Error(`[writeon] ${kind} "${key}" is defined by both "${prev}" and "${ext}".`)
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
  for (const ext of all) {
    for (const attribute of ext.spec.attributes ?? []) {
      for (const type of attribute.types) {
        const spec = nodes[type]
        if (!spec) continue
        claim('Attribute', `${type}.${attribute.name}`, ext.name)
        if (spec.attrs?.[attribute.name]) {
          throw new Error(
            `[writeon] Extension "${ext.name}" adds attribute "${attribute.name}" to "${type}", which already has it.`,
          )
        }
        nodes[type] = withAttribute(spec, attribute)
      }
    }
  }
  return new Schema({ nodes, marks: outermostFirst(marks) })
}

/**
 * Marks whose spec has `outermost: true` (@internal; `highlight()` uses it)
 * come first in the schema, so they wrap the other marks wherever the
 * extension is in the list. A highlight must: a `<mark>` inside
 * `<span style="color">` or `<a>` resets the text to the browser's black.
 */
function outermostFirst(marks: Record<string, MarkSpec>): Record<string, MarkSpec> {
  const entries = Object.entries(marks)
  const outer = entries.filter(([, spec]) => spec.outermost === true)
  if (outer.length === 0) return marks
  return Object.fromEntries([...outer, ...entries.filter(([, spec]) => spec.outermost !== true)])
}

/** A node spec with one more attribute: stored, parsed from the DOM and rendered. */
function withAttribute(spec: NodeSpec, attribute: NodeAttribute): NodeSpec {
  const { name, validate } = attribute
  const read = (element: HTMLElement): unknown => {
    const value = attribute.parse(element)
    return value === undefined || (validate && !validate(value)) ? attribute.default : value
  }
  return {
    ...spec,
    attrs: {
      ...spec.attrs,
      [name]: {
        default: attribute.default,
        ...(validate && {
          validate: (value: unknown) => {
            if (value !== attribute.default && !validate(value)) {
              throw new RangeError(`[writeon] Invalid value for ${name}: ${JSON.stringify(value)}`)
            }
          },
        }),
      },
    },
    ...(spec.parseDOM && {
      parseDOM: spec.parseDOM.map((rule): TagParseRule => {
        const own = rule.getAttrs
        return {
          ...rule,
          getAttrs: (element: HTMLElement) => {
            const base = own ? own(element) : (rule.attrs ?? {})
            if (base === false || base === null) return base
            return { ...base, [name]: read(element) }
          },
        }
      }),
    }),
    ...(spec.toDOM && {
      toDOM: (node: PMNode) =>
        addDOMAttrs(
          (spec.toDOM as (n: PMNode) => DOMOutputSpec)(node),
          attribute.render(node.attrs[name]),
        ),
    }),
  }
}

/** Merge attributes into the outer element of an output spec (styles are joined). */
function addDOMAttrs(
  out: DOMOutputSpec,
  extra: Readonly<Record<string, string>> | null,
): DOMOutputSpec {
  if (!extra) return out
  if (Array.isArray(out)) {
    const [tag, ...rest] = out as unknown[]
    const first = rest[0]
    const own =
      first && typeof first === 'object' && !Array.isArray(first) && !('nodeType' in first)
        ? (rest.shift() as Record<string, string>)
        : {}
    const merged: Record<string, string> = { ...own, ...extra }
    if (own.style && extra.style)
      merged.style = `${own.style.replace(/;?\s*$/, ';')} ${extra.style}`
    return [tag, merged, ...rest] as unknown as DOMOutputSpec
  }
  const element = (out as { dom?: unknown }).dom ?? out
  if (element && typeof (element as Element).setAttribute === 'function') {
    for (const [key, value] of Object.entries(extra)) {
      const previous = key === 'style' ? (element as Element).getAttribute('style') : null
      ;(element as Element).setAttribute(key, previous ? `${previous}; ${value}` : value)
    }
  }
  return out
}
