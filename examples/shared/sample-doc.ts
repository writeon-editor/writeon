import type { DocJSON } from '@mfsv-rte/core'

export const sampleDoc: DocJSON = {
  type: 'doc',
  schemaVersion: 1,
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'mfsv-rte sinovi' }] },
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
            { type: 'link', attrs: { href: 'https://github.com/mfsv-rte/mfsv-rte', title: null } },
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
