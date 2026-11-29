/**
 * Convert between `DocJSON` and HTML (`toHTML`, `fromHTML`) and clean up
 * pasted Word and Google Docs content (`officePaste`).
 *
 * @packageDocumentation
 * @module @mfsv-rte/html
 */

export { cleanOfficeHTML, officePaste } from './office'
export type { FromHTMLOptions } from './parse'
export { fromHTML } from './parse'
export type { ToHTMLOptions } from './render'
export { toHTML } from './render'
