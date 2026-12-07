---
source: 85715ecc
---

# Saqlash va yuklash

Muharrir o'zi hech narsani saqlamaydi. Ilovangiz hujjatni `editor.getJSON()` bilan oladi, serveringizga yuboradi va saqlaydi (masalan, ma'lumotlar bazasidagi JSON yoki text ustunida). Qayta tahrirlash uchun saqlangan JSON'ni `content` qilib berasiz.

Pastdagi muharrirda yozing: har bir tugma bosish o'zgarish, lekin qoralama faqat yozishni yarim soniya to'xtatganingizdan keyin saqlanadi. Shu hujjatni HTML va Markdown ko'rinishida ko'rish uchun chiqishni almashtiring.

<Demo name="saving">

<<< @/snippets/l10n/uz/demo-saving.ts

</Demo>

Hammasi bir joyda:

<<< @/snippets/l10n/uz/saving.ts

## onChange

`onChange` **har bir** o'zgarishdan keyin ishlaydi. Kichik hujjatlar uchun har bir tugma bosilganda hujjatni serializatsiya qilish arzon, lekin har safar serverga yuborish arzon emas: `@writeon/core`'dagi `debounce()`'dan foydalaning. U chaqiruvlar berilgan vaqtga to'xtashini kutadi, keyin oxirgi argumentlar bilan bir marta ishlaydi. Kutilayotgan chaqiruvni hozir bajarish uchun `flush()` (sahifadan chiqib ketishdan oldin) va uni bekor qilish uchun `cancel()` bor.

## HTML

`@writeon/html` ikki tomonga o'giradi:

- `toHTML(doc, { extensions })` semantik HTML chiqaradi. U serverda ham ishlaydi (DOM kerak emas).
- `fromHTML(html, { extensions })` HTML'ni inert `<template>` ichida parse qiladi, shuning uchun undagi skriptlar hech qachon ishlamaydi va rasmlar yuklanmaydi. Serverda `document` bering (masalan, `linkedom` yoki `jsdom`'dan).
- `inspectHTML(html, { extensions })` xuddi shunday parse qiladi va hujjat saqlamaydigan narsalarni ham ro'yxat qiladi. HTML'ni boshqa editordan ko'chirishdan oldin ishlating: [Mavjud HTML'ni ko'chirish](../recipes/existing-html) sahifasiga qarang.

`officePaste()` Word va Google Docs'dan joylashtirilgan matnni tozalaydigan extension (kengaytma).

::: tip Foydalanuvchi kontentini ko'rsatish
`toHTML()` o'ziga berilgan hujjatga ishonadi. Brauzerdan kelgan hujjatlarni avval tekshiring yoki `@writeon/server`'dagi `toSafeHTML()`'dan foydalaning. [Xavfsizlik](./security) sahifasiga qarang.
:::

## Markdown

`@writeon/markdown` GitHub-flavoured Markdown'ni, jumladan jadvallar va vazifalar ro'yxatini o'qiydi va yozadi. Markdown ichidagi xom HTML matnligicha qoladi. Tagiga chizishning Markdown sintaksisi yo'q, shuning uchun u tashlab yuboriladi.

`markdownPaste()` joylashtirilgan Markdown'ni formatlangan kontentga aylantiradi; parser muharrir birinchi marta fokus olganda yuklanadi.
