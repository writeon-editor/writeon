// Plain Node: toHTML must work without a DOM; fromHTML must explain what it needs.
import { basic } from '@mfsv-rte/core/presets'
import { describe, expect, it } from 'vitest'
import { fromHTML, toHTML } from './index'

const extensions = basic()

describe('without a DOM', () => {
  it('toHTML renders', () => {
    const doc = {
      type: 'doc' as const,
      schemaVersion: 1,
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hi' }] }],
    }
    expect(toHTML(doc, { extensions })).toBe('<p>hi</p>')
  })

  it('fromHTML asks for a document', () => {
    expect(() => fromHTML('<p>x</p>', { extensions })).toThrow(/needs a DOM/)
  })
})
