---
source: 662b1d80
---

# Backend'ingizdan mention'lar

Mention (eslatma) uchun standart kit'ga `mentions` sifatida qidiruv funksiyasini bering:

<<< @/snippets/l10n/uz/mentions.ts

- Menyu so'z boshidagi `@`'dan keyin ochiladi va bo'shliq, Escape bosilganda yoki hech narsa mos kelmaganda yopiladi.
- Kishini tanlash `id` va `label`'li mention node'ini qo'shadi; `id` siz saqlab, keyinroq aniqlaydigan qiymatdir. Ikkalasini ham schema tekshiradi.
- Natijalar ekran o'quvchilarga e'lon qilinadi ("5 suggestions"), fokus esa hech qachon muharrirdan chiqmaydi.

Mention'lar hujjatda oddiy ma'lumot. Odamlarga xabar yuborish uchun serverda tekshirilgan hujjatdan mention node'larini o'qing:

```ts
import type { NodeJSON } from '@mfsv-rte/core'

function mentionedIds(node: NodeJSON, out = new Set<string>()): Set<string> {
  if (node.type === 'mention' && typeof node.attrs?.id === 'string') out.add(node.attrs.id)
  for (const child of node.content ?? []) mentionedIds(child, out)
  return out
}
```

Kit'siz `@mfsv-rte/ui`'dagi `createSuggestionMenu(editor, { char: '@', items, label })`'ni `@mfsv-rte/advanced`'dagi `insertMention()` bilan birga ishlating.
