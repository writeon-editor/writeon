---
source: e6cbfb66
---

# Saqlash va yuklash

<<< @/snippets/l10n/uz/saving.ts

## onChange

`onChange` **har bir** o'zgarishdan keyin ishlaydi. Kichik hujjatlar uchun har bir tugma bosilganda hujjatni serializatsiya qilish arzon, lekin saqlash uchun `@mfsv-rte/core`'dagi `debounce()`'dan foydalaning: unda oxirgi kutilayotgan chaqiruv uchun `flush()` (sahifadan chiqib ketishdan oldin) va `cancel()` bor.

## HTML

`@mfsv-rte/html` ikki tomonga o'giradi:

- `toHTML(doc, { extensions })` semantik HTML chiqaradi. U serverda ham ishlaydi (DOM kerak emas).
- `fromHTML(html, { extensions })` HTML'ni inert `<template>` ichida parse qiladi, shuning uchun undagi skriptlar hech qachon ishlamaydi va rasmlar yuklanmaydi. Serverda `document` bering (masalan, `linkedom` yoki `jsdom`'dan).

`officePaste()` Word va Google Docs'dan joylashtirilgan matnni tozalaydigan extension (kengaytma).

::: tip Foydalanuvchi kontentini ko'rsatish
`toHTML()` o'ziga berilgan hujjatga ishonadi. Brauzerdan kelgan hujjatlarni avval tekshiring yoki `@mfsv-rte/server`'dagi `toSafeHTML()`'dan foydalaning. [Xavfsizlik](./security) sahifasiga qarang.
:::

## Markdown

`@mfsv-rte/markdown` GitHub-flavoured Markdown'ni, jumladan jadvallar va vazifalar ro'yxatini o'qiydi va yozadi. Markdown ichidagi xom HTML matnligicha qoladi. Tagiga chizishning Markdown sintaksisi yo'q, shuning uchun u tashlab yuboriladi.

`markdownPaste()` joylashtirilgan Markdown'ni formatlangan kontentga aylantiradi; parser muharrir birinchi marta fokus olganda yuklanadi.
