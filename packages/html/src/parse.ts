import { type DocJSON, type NodeJSON, SCHEMA_VERSION } from '@writeon/core'
import type { Extension } from '@writeon/core/extension'
import { DOMParser as PMDOMParser } from 'prosemirror-model'
import { schemaFor } from './schema'

/** Options for `fromHTML()`. */
export interface FromHTMLOptions {
  /** The same extensions the editor uses. */
  extensions: readonly Extension[]
  /**
   * A `Document` to parse with. Defaults to the global `document`, so this is
   * only needed outside the browser, e.g. in Node with linkedom or jsdom:
   * `fromHTML(html, { extensions, document: parseHTML('').document })`.
   */
  document?: Document
}

/**
 * Turn HTML (an import, a stored legacy value, pasted content) into a
 * document. Parsing happens in an inert template, so scripts never run and
 * images never load; the result keeps only what the extensions' schema
 * allows (unknown tags, `style`, event handlers and unsafe URLs are dropped).
 *
 * @example
 * ```ts
 * const doc = fromHTML('<p>Hello <b>world</b></p>', { extensions })
 * editor.setContent(doc)
 * ```
 */
export function fromHTML(html: string, options: FromHTMLOptions): DocJSON {
  const template = templateFor(options)
  template.innerHTML = html
  return parseInto(PMDOMParser.fromSchema(schemaFor(options.extensions)), template)
}

/** @internal An inert `<template>` from the given or global document. */
export function templateFor(options: FromHTMLOptions): HTMLTemplateElement {
  const doc = options.document ?? (typeof document === 'undefined' ? undefined : document)
  if (!doc) {
    throw new TypeError(
      '[writeon] fromHTML needs a DOM. Outside the browser pass one: ' +
        "fromHTML(html, { extensions, document }) — e.g. from linkedom's parseHTML('').",
    )
  }
  const template = doc.createElement('template')
  // Never fall back to a normal element: in a live document, <img onerror>
  // would load and run before the schema could drop it.
  if (!template.content)
    throw new TypeError(
      '[writeon] The given document lacks <template> support. Use a DOM that has it, ' +
        "e.g. linkedom's parseHTML('').document or jsdom.",
    )
  return template
}

/** @internal Parse a template's content into a document. */
export function parseInto(parser: PMDOMParser, template: HTMLTemplateElement): DocJSON {
  const node = parser.parse(template.content)
  const json = node.toJSON() as { content?: NodeJSON[] }
  return { type: 'doc', schemaVersion: SCHEMA_VERSION, content: json.content ?? [] }
}
