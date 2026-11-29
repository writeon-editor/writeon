import type { DocJSON } from '@writeon/core'

export const sampleDoc: DocJSON = {
  type: 'doc',
  schemaVersion: 1,
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Writeon sinovi' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Bu matn ' },
        { type: 'text', text: 'headless', marks: [{ type: 'bold' }] },
        { type: 'text', text: ' editorda yozilgan. Stil — ' },
        { type: 'text', text: 'Tailwind CSS', marks: [{ type: 'italic' }] },
        { type: 'text', text: ', kutubxona esa hech qanday stil bermaydi. ' },
        {
          type: 'text',
          text: 'Repo',
          marks: [
            {
              type: 'link',
              attrs: { href: 'https://github.com/writeon-editor/writeon', title: null },
            },
          ],
        },
        { type: 'text', text: '.' },
      ],
    },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Sinab ko‘ring' }] },
    {
      type: 'bulletList',
      content: [
        li('Matnni belgilab, toolbar yoki Ctrl/⌘+B bilan qalin qiling'),
        li('Yangi qatorda "## " yozing — sarlavha bo‘ladi, "- " — ro‘yxat'),
        li('**ikki yulduz** orasida yozing — qalin bo‘ladi'),
        li('Tab — ro‘yxat ichida ichkariga suradi, tashqarida fokusni chiqaradi'),
      ],
    },
    {
      type: 'blockquote',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Pastdagi panellar: saqlanadigan JSON va serverda tozalangan HTML.',
            },
          ],
        },
      ],
    },
  ],
}

function li(text: string) {
  return { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] }
}

/** HTML for the import demo: some real markup plus things the schema must drop. */
export const sampleImportHTML = `<h2>Word yoki saytdan olingan matn</h2>
<p style="color:red" onclick="alert(1)">Oddiy <b>qalin</b>, <i>kursiv</i> va <a href="https://example.com">havola</a>.</p>
<p><a href="javascript:alert(1)">Xavfli havola</a> matn bo'lib qoladi.</p>
<img src="x" onerror="alert('xss')">
<script>alert('xss')</script>
<ul><li>birinchi</li><li>ikkinchi</li></ul>`
