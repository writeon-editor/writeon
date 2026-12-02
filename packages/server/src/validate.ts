import {
  DEFAULT_PROTOCOLS,
  type DocJSON,
  isAllowedUrl,
  migrateDoc,
  SCHEMA_VERSION,
} from '@writeon/core'
import { createSchema, type Extension } from '@writeon/core/extension'
import {
  type Attrs,
  Fragment,
  type Mark,
  type MarkType,
  type NodeType,
  type Node as PMNode,
  type Schema,
} from 'prosemirror-model'

/** Kind of problem reported in an `Issue`. */
export type IssueCode =
  | 'invalid-json'
  | 'invalid-shape'
  | 'version'
  | 'limit'
  | 'forbidden-key'
  | 'unknown-node'
  | 'unknown-mark'
  | 'unknown-attr'
  | 'invalid-attr'
  | 'unsafe-url'
  | 'invalid-content'

/** Something that was wrong with the input. `path` points into the input, e.g. `content[2].marks[0]`. */
export interface Issue {
  /** Kind of problem. */
  code: IssueCode
  /** Where in the input the problem is; `''` for the document itself. */
  path: string
  /** Human-readable description, in English. */
  message: string
}

/** Size limits for `validate()`. Exceeding any of them rejects the document. */
export interface ValidateLimits {
  /** Maximum size of the serialized input in bytes (UTF-8). Default 1 000 000. */
  maxBytes?: number
  /** Maximum nesting depth. Default 32. */
  maxDepth?: number
  /** Maximum number of nodes and marks. Default 50 000. */
  maxNodes?: number
}

/** Options for `validate()`. */
export interface ValidateOptions {
  /** The same extensions the editor uses. Pass one shared array; its schema is cached. */
  extensions: readonly Extension[]
  /**
   * `'strip'` (default) removes what is invalid and reports it in `removed`.
   * `'strict'` rejects the whole document if anything would be removed.
   * Limit violations are always rejected.
   */
  mode?: 'strip' | 'strict'
  /** Size limits. Defaults are listed on `ValidateLimits`. */
  limits?: ValidateLimits
  /**
   * Allowed protocols for every `href`/`src` attribute. Default: those of the `link()`
   * extension in `extensions` (`link({ protocols })`), or http, https, mailto and tel.
   */
  urls?: {
    /** Allowed URL protocols, without the colon. */
    protocols?: readonly string[]
  }
}

/** Result of `validate()`: the clean document, or why it was rejected. */
export type ValidateResult =
  | {
      /** The document is accepted. */
      ok: true
      /** The rebuilt document, migrated to the current `schemaVersion`. */
      doc: DocJSON
      /** What was stripped from the input. Always empty in `'strict'` mode. */
      removed: Issue[]
    }
  | {
      /** The document is rejected. */
      ok: false
      /** Why it was rejected. */
      errors: Issue[]
    }

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const NODE_KEYS = new Set(['type', 'attrs', 'content', 'text', 'marks'])
const URL_ATTRS = new Set(['href', 'src'])

const schemaCache = new WeakMap<readonly Extension[], Schema>()

/** @internal Shared with the renderer. */
export function schemaFor(extensions: readonly Extension[]): Schema {
  let schema = schemaCache.get(extensions)
  if (!schema) {
    schema = createSchema(extensions)
    schemaCache.set(extensions, schema)
  }
  return schema
}

/** The URL protocols of the `link()` extension (`link({ protocols })`), or the defaults. */
function linkProtocols(schema: Schema): readonly string[] {
  const spec = schema.marks.link?.spec as { protocols?: readonly string[] } | undefined
  return spec?.protocols ?? DEFAULT_PROTOCOLS
}

class LimitError extends Error {}

/**
 * Check a document received from a client before storing it. Never trust what
 * the editor sends: a request can be crafted by hand.
 *
 * The input is never mutated or passed through: the result is rebuilt from
 * scratch using only what the schema allows.
 *
 * @example
 * ```ts
 * const result = validate(req.body.doc, { extensions })
 * if (!result.ok) return res.status(400).json(result.errors)
 * await db.save(result.doc)
 * ```
 */
export function validate(input: unknown, options: ValidateOptions): ValidateResult {
  const strict = options.mode === 'strict'
  const maxBytes = options.limits?.maxBytes ?? 1_000_000
  const maxDepth = options.limits?.maxDepth ?? 32
  const maxNodes = options.limits?.maxNodes ?? 50_000
  const schema = schemaFor(options.extensions)
  const protocols = options.urls?.protocols ?? linkProtocols(schema)
  const issues: Issue[] = []
  const fail = (code: IssueCode, path: string, message: string): ValidateResult => ({
    ok: false,
    errors: [{ code, path, message }],
  })

  // 1. Size and parsing.
  let raw: unknown = input
  let text: string
  try {
    text = typeof input === 'string' ? input : JSON.stringify(input)
  } catch {
    return fail('invalid-shape', '', 'Input cannot be serialized (cyclic or unsupported values).')
  }
  if (typeof text !== 'string') return fail('invalid-shape', '', 'Input is not a document.')
  if (utf8Length(text) > maxBytes) {
    return fail('limit', '', `Document is larger than ${maxBytes} bytes.`)
  }
  if (typeof input === 'string') {
    try {
      raw = JSON.parse(input)
    } catch {
      return fail('invalid-json', '', 'Input is not valid JSON.')
    }
  }

  // 2. Root shape and version.
  if (!isPlainObject(raw) || raw.type !== 'doc' || !Array.isArray(raw.content)) {
    return fail('invalid-shape', '', 'Expected { type: "doc", schemaVersion, content: [...] }.')
  }
  const version = raw.schemaVersion
  if (version !== undefined && (typeof version !== 'number' || !Number.isInteger(version))) {
    return fail('version', 'schemaVersion', 'schemaVersion must be an integer.')
  }
  let content: unknown[]
  try {
    content = migrateDoc({
      type: 'doc',
      schemaVersion: (version as number | undefined) ?? 1,
      content: raw.content as DocJSON['content'],
    }).content
  } catch (error) {
    return fail('version', 'schemaVersion', (error as Error).message)
  }

  // 3. Rebuild the document node by node.
  let count = 0
  const report = (code: IssueCode, path: string, message: string): void => {
    issues.push({ code, path, message })
  }

  const buildMarks = (rawMarks: unknown, path: string, depth: number): readonly Mark[] => {
    if (rawMarks === undefined) return []
    if (!Array.isArray(rawMarks)) {
      report('invalid-shape', `${path}.marks`, 'marks must be an array.')
      return []
    }
    let set: readonly Mark[] = []
    rawMarks.forEach((rawMark, i) => {
      const markPath = `${path}.marks[${i}]`
      if (++count > maxNodes) throw new LimitError(`More than ${maxNodes} nodes and marks.`)
      if (!isPlainObject(rawMark) || typeof rawMark.type !== 'string') {
        report('invalid-shape', markPath, 'A mark must be an object with a type.')
        return
      }
      checkKeys(rawMark, markPath, new Set(['type', 'attrs']), depth)
      const type: MarkType | undefined = schema.marks[rawMark.type]
      if (!type) {
        report('unknown-mark', markPath, `Unknown mark "${rawMark.type}".`)
        return
      }
      const attrs = buildAttrs(type.spec.attrs ?? {}, rawMark.attrs, markPath, depth)
      if (attrs === null) return
      try {
        // addToSet applies `excludes` (e.g. no bold inside code) and dedupes.
        set = type.create(attrs).addToSet(set)
      } catch (error) {
        report('invalid-attr', markPath, (error as Error).message)
      }
    })
    return set
  }

  const buildAttrs = (
    specAttrs: Record<string, unknown>,
    rawAttrs: unknown,
    path: string,
    depth: number,
  ): Attrs | null => {
    const attrs: Record<string, unknown> = {}
    if (rawAttrs === undefined || rawAttrs === null) return attrs
    if (!isPlainObject(rawAttrs)) {
      report('invalid-shape', `${path}.attrs`, 'attrs must be an object.')
      return attrs
    }
    checkKeys(rawAttrs, `${path}.attrs`, null, depth)
    for (const key of Object.keys(rawAttrs)) {
      if (FORBIDDEN_KEYS.has(key)) continue
      const attrPath = `${path}.attrs.${key}`
      if (!Object.prototype.hasOwnProperty.call(specAttrs, key)) {
        report('unknown-attr', attrPath, `Unknown attribute "${key}".`)
        continue
      }
      let value = rawAttrs[key]
      if (isPlainObject(value)) {
        // A flat object of plain values (e.g. an embed's props), copied so
        // nothing but own, ordinary keys survive.
        const flat = flatObject(value)
        if (!flat) {
          report(
            'invalid-attr',
            attrPath,
            'Object attributes may only hold strings, numbers, booleans or null, at most 64 keys.',
          )
          continue
        }
        value = flat
      } else if (Array.isArray(value)) {
        // A flat list of plain values (e.g. a table cell's colwidth), copied.
        const list = flatArray(value)
        if (!list) {
          report(
            'invalid-attr',
            attrPath,
            'List attributes may only hold strings, numbers, booleans or null, at most 1000 items.',
          )
          continue
        }
        value = list
      } else if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) {
        report(
          'invalid-attr',
          attrPath,
          'Attribute values must be strings, numbers, booleans, null, or a flat object or list of those.',
        )
        continue
      }
      if (URL_ATTRS.has(key) && typeof value === 'string' && !isAllowedUrl(value, protocols)) {
        report(
          'unsafe-url',
          attrPath,
          `URL "${value.slice(0, 100)}" uses a protocol that is not allowed.`,
        )
        return null
      }
      attrs[key] = value
    }
    return attrs
  }

  const checkKeys = (
    obj: Record<string, unknown>,
    path: string,
    allowed: ReadonlySet<string> | null,
    depth: number,
  ): void => {
    if (depth > maxDepth) throw new LimitError(`Document is nested deeper than ${maxDepth} levels.`)
    for (const key of Object.keys(obj)) {
      if (FORBIDDEN_KEYS.has(key))
        report('forbidden-key', `${path}.${key}`, `Key "${key}" is not allowed.`)
      else if (allowed && !allowed.has(key))
        report('unknown-attr', `${path}.${key}`, `Unknown key "${key}".`)
    }
  }

  /** Returns the nodes that replace `rawNode`: one node, its salvaged children, or nothing. */
  const buildNode = (rawNode: unknown, path: string, depth: number): PMNode[] => {
    if (depth > maxDepth) throw new LimitError(`Document is nested deeper than ${maxDepth} levels.`)
    if (++count > maxNodes) throw new LimitError(`More than ${maxNodes} nodes and marks.`)
    if (!isPlainObject(rawNode) || typeof rawNode.type !== 'string') {
      report('invalid-shape', path, 'A node must be an object with a type.')
      return []
    }
    checkKeys(rawNode, path, NODE_KEYS, depth)

    const type: NodeType | undefined = schema.nodes[rawNode.type]
    if (!type || type === schema.topNodeType) {
      report('unknown-node', path, `Unknown node "${rawNode.type}". Its content was kept.`)
      return buildChildren(rawNode.content, path, depth)
    }

    if (type.isText) {
      if (typeof rawNode.text !== 'string' || rawNode.text === '') {
        report('invalid-shape', path, 'A text node needs non-empty text.')
        return []
      }
      return [schema.text(rawNode.text, buildMarks(rawNode.marks, path, depth))]
    }

    const marks = buildMarks(rawNode.marks, path, depth)
    let attrs = buildAttrs(type.spec.attrs ?? {}, rawNode.attrs, path, depth)
    const children = buildChildren(rawNode.content, path, depth)
    if (attrs === null) {
      // An unsafe URL on the node itself (e.g. an image src): drop the node, keep its content.
      return children
    }

    // Attribute values are validated when a node is created; try the given
    // values first, then the defaults.
    try {
      type.create(attrs)
    } catch (error) {
      report('invalid-attr', path, `${(error as Error).message} Defaults were used.`)
      attrs = {}
      try {
        type.create(attrs)
      } catch {
        report('invalid-content', path, `Node "${type.name}" was removed. Its content was kept.`)
        return children
      }
    }

    // Checks across attributes that a node type defines (an embed's props
    // depend on its kind); a node that fails them is removed.
    const validateAttrs = type.spec.validateAttrs as ((a: Attrs) => string | null) | undefined
    const problem = validateAttrs?.(type.create(attrs).attrs)
    if (problem) {
      report('invalid-attr', path, `${problem} Node "${type.name}" was removed.`)
      return children
    }

    try {
      return [type.createChecked(attrs, fitContent(type, children, path), marks)]
    } catch {
      report('invalid-content', path, `Node "${type.name}" was removed. Its content was kept.`)
      return children
    }
  }

  const buildChildren = (rawContent: unknown, path: string, depth: number): PMNode[] => {
    if (rawContent === undefined) return []
    if (!Array.isArray(rawContent)) {
      report('invalid-shape', `${path}.content`, 'content must be an array.')
      return []
    }
    return rawContent.flatMap((child, i) =>
      buildNode(child, `${path ? `${path}.` : ''}content[${i}]`, depth + 1),
    )
  }

  /** Make children fit `type`'s content expression, dropping or wrapping what does not. */
  const fitContent = (type: NodeType, children: PMNode[], path: string): Fragment => {
    let nodes = children
    if (type.inlineContent) {
      // Blocks inside a text block: keep their inline content.
      nodes = nodes.flatMap((node) => {
        if (node.isInline) return [node]
        report(
          'invalid-content',
          path,
          `"${node.type.name}" cannot be inside "${type.name}"; its text was kept.`,
        )
        const inline: PMNode[] = []
        node.descendants((d) => {
          if (d.isInline) inline.push(d)
          return !d.isInline
        })
        return inline
      })
      nodes = nodes.map((node) => {
        const allowed = node.marks.filter((m) => type.allowsMarkType(m.type))
        if (allowed.length === node.marks.length) return node
        report('invalid-content', path, `Some marks are not allowed in "${type.name}".`)
        return node.mark(allowed)
      })
    } else {
      // Inline content where blocks are expected: wrap runs in the default text block.
      const wrapper = schema.nodes.paragraph
      const wrapped: PMNode[] = []
      let run: PMNode[] = []
      const flush = (): void => {
        if (run.length === 0) return
        if (wrapper) wrapped.push(wrapper.create(null, run))
        run = []
      }
      for (const node of nodes) {
        if (node.isInline) run.push(node)
        else {
          flush()
          wrapped.push(node)
        }
      }
      flush()
      nodes = wrapped
    }

    // Keep children in order as long as the content expression accepts them.
    let match = type.contentMatch
    const kept: PMNode[] = []
    for (const node of nodes) {
      const next = match.matchType(node.type)
      if (next) {
        kept.push(node)
        match = next
      } else {
        report(
          'invalid-content',
          path,
          `"${node.type.name}" is not allowed in "${type.name}" here.`,
        )
      }
    }
    const fill = match.fillBefore(Fragment.empty, true)
    return Fragment.from(kept).append(fill ?? Fragment.empty)
  }

  let doc: PMNode
  try {
    const children = buildChildren(content, '', 0)
    doc = schema.topNodeType.createChecked(null, fitContent(schema.topNodeType, children, ''))
    doc.check()
  } catch (error) {
    if (error instanceof LimitError) return fail('limit', '', error.message)
    return fail(
      'invalid-content',
      '',
      `Document could not be repaired: ${(error as Error).message}`,
    )
  }

  if (strict && issues.length > 0) return { ok: false, errors: issues }
  const json = doc.toJSON() as { content?: DocJSON['content'] }
  return {
    ok: true,
    doc: { type: 'doc', schemaVersion: SCHEMA_VERSION, content: json.content ?? [] },
    removed: issues,
  }
}

function flatObject(value: Record<string, unknown>): Record<string, unknown> | null {
  const keys = Object.keys(value)
  if (keys.length > 64) return null
  const out: Record<string, unknown> = {}
  for (const key of keys) {
    if (FORBIDDEN_KEYS.has(key)) return null
    const item = value[key]
    if (item !== null && !['string', 'number', 'boolean'].includes(typeof item)) return null
    out[key] = item
  }
  return out
}

function flatArray(value: unknown[]): unknown[] | null {
  if (value.length > 1000) return null
  const out: unknown[] = []
  for (let i = 0; i < value.length; i++) {
    // Holes and extra keys on the array are not copied; holes are rejected.
    if (!Object.prototype.hasOwnProperty.call(value, i)) return null
    const item = value[i]
    if (item !== null && !['string', 'number', 'boolean'].includes(typeof item)) return null
    out.push(item)
  }
  return out
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function utf8Length(text: string): number {
  let bytes = 0
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (code < 0x80) bytes += 1
    else if (code < 0x800) bytes += 2
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4
      i++
    } else bytes += 3
  }
  return bytes
}
