// @vitest-environment jsdom
import { createEditor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanOfficeHTML, fromHTML, officePaste } from './index'

const extensions = basic()

// Trimmed from what Word for Windows/Mac puts on the clipboard.
const bullet = (level: number, text: string, marker = '·') =>
  `<p class=MsoListParagraphCxSpMiddle style='text-indent:-18.0pt;mso-list:l0 level${level} lfo1'>` +
  `<![if !supportLists]><span style='font-family:Symbol'><span style='mso-list:Ignore'>${marker}` +
  `<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;&nbsp; </span></span></span><![endif]>` +
  `<span lang=EN-US>${text}<o:p></o:p></span></p>`
const numbered = (n: string, text: string) =>
  `<p class=MsoListParagraph style='mso-list:l1 level1 lfo2'><!--[if !supportLists]-->` +
  `<span style='mso-list:Ignore'>${n}<span>&nbsp;&nbsp; </span></span><!--[endif]-->${text}</p>`

const t = (text: string) => ({ type: 'text', text })
const p = (text: string) => ({ type: 'paragraph', content: [t(text)] })
const li = (...content: unknown[]) => ({ type: 'listItem', content })

describe('cleanOfficeHTML', () => {
  it('turns Word list paragraphs into nested lists', () => {
    const html =
      `<html xmlns:o="urn:schemas-microsoft-com:office:office"><body>` +
      `<p class=MsoNormal>Intro<o:p></o:p></p>` +
      bullet(1, 'one') +
      bullet(2, 'one.a', 'o') +
      bullet(1, 'two') +
      `<p class=MsoNormal>Between</p>` +
      numbered('3.', 'three') +
      numbered('4.', 'four') +
      `</body></html>`
    expect(fromHTML(cleanOfficeHTML(html), { extensions }).content).toEqual([
      p('Intro'),
      {
        type: 'bulletList',
        content: [li(p('one'), { type: 'bulletList', content: [li(p('one.a'))] }), li(p('two'))],
      },
      p('Between'),
      { type: 'orderedList', attrs: { order: 3 }, content: [li(p('three')), li(p('four'))] },
    ])
  })

  it('leaves other HTML alone', () => {
    const html = '<p>plain <b>bold</b></p>'
    expect(cleanOfficeHTML(html)).toBe(html)
  })
})

describe('officePaste', () => {
  let editor: ReturnType<typeof createEditor> | null = null
  afterEach(() => {
    editor?.destroy()
    editor = null
  })

  it('applies to pasted HTML', () => {
    const element = document.createElement('div')
    document.body.append(element)
    editor = createEditor({ extensions: [...extensions, officePaste()], label: 'Text', element })
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    view.pasteHTML(
      `<html xmlns:o="urn:schemas-microsoft-com:office:office">${bullet(1, 'a')}${bullet(1, 'b')}</html>`,
      new Event('paste') as ClipboardEvent,
    )
    expect(editor.getJSON().content).toEqual([
      { type: 'bulletList', content: [li(p('a')), li(p('b'))] },
    ])
  })
})
