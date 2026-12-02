---
source: 698802f4
---

# Maxsus bloklar

Ba'zi kontent matn emas: olib ketish filiallari ro'yxati, mahsulotlar karuseli, xarita. Uni **maxsus blok** (embed) sifatida saqlang, komponentni esa front'ingiz chizsin.

::: warning Tajribaviy
`@writeon/advanced/embed` API'si hali minor relizda o'zgarishi mumkin ([Barqarorlik](../guide/stability) sahifasiga qarang). Saqlangan bloklar har holda yuklanaveradi.
:::

<<< @/snippets/l10n/uz/embeds.ts

- **Hujjatda saqlanadi:** `{ type: 'embed', attrs: { kind: 'product-list', props: { category: 'drills', limit: 8 } } }`. Foydalanuvchi uni yozib buza olmaydi: editorda u `[[Products]]` belgisi bo'lib ko'rinadi, uni tanlash, ko'chirish va o'chirish mumkin.
- **Front'ingiz** blokni `kind` bo'yicha topadi: JSON'da yoki `toHTML()` bergan HTML'da — `<div data-embed="product-list" data-props="{…}">[[Products]]</div>`. Shu elementni komponent bilan almashtiring; `[[Products]]` matni JavaScript'siz holat uchun.
- **Sozlamalar** (`props`) — tiplangan maydonlar: `string`, `number` (`min`, `max`, `integer` bilan), `boolean` va `enum` (qat'iy `options`), har biri `required` yoki `default` bilan. `embedPropsError(kind, props)` formangiz uchun nima noto'g'ri ekanini aytadi.
- **Serverda** `validate()` kind'i sozlanmagan yoki props'i mos kelmagan blokni olib tashlaydi (noma'lum maydon, noto'g'ri tip, to'ldirilmagan majburiy maydon). Props doim oddiy qiymatlardan iborat tekis obyekt.
- **Markdown:** alohida qatorda `[[product-list {"category":"drills","limit":8}]]`, `fromMarkdown()` uni qaytib o'qiydi.
- **UI:** `embedKinds(editor)` menyu uchun kind'lar ro'yxatini, `selectedEmbed(editor)` esa sozlamalar formasi uchun tanlangan blokni beradi.
