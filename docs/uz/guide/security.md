---
source: cdb3a9a1
---

# Xavfsizlik

**Backend muharrir natijasiga hech qachon ishonmaydi.** Brauzer yuborgan har qanday narsani soxtalashtirish mumkin; u umuman muharrirdan kelmagan bo'lishi ham mumkin. Hujjatni saqlashdan oldin tekshiring, saqlangan hujjatlarni esa faqat schema (sxema) ruxsat bergan narsani chiqaradigan funksiya bilan ko'rsating.

## validate() va toSafeHTML()

`@writeon/server`'da ikkalasi ham bor. Unga muharrirdagi extension'larning (kengaytmalarning) aynan o'zini bering:

<<< @/snippets/l10n/uz/server.ts

`validate()`:

- JSON tuzilishini tekshiradi va `__proto__`, `constructor` hamda `prototype` kalitlarini rad etadi;
- cheklovlarni qo'llaydi: sukut bo'yicha hajm (1 MB), chuqurlik (32) va node'lar soni (50 000);
- noma'lum node, mark va atributlarni, noto'g'ri atribut qiymatlarini va schema ruxsat bermagan kontentni olib tashlaydi;
- manzili ruxsat etilmagan havola va rasmlarni (`javascript:`, `data:` va hokazo) olib tashlaydi. Ruxsat etilgan protokollar siz bergan extension'lardagi `link()`'dan olinadi (`basic({ link: { protocols } })`), shuning uchun server aynan muharrir qabul qilganini qabul qiladi; `urls: { protocols }` ularni almashtiradi;
- `'strip'` rejimida (sukut bo'yicha) tozalangan hujjatni va nima olib tashlanganini qaytaradi; `'strict'` rejimida esa buning o'rniga butun hujjatni rad etadi.

`toSafeHTML()` faqat schema biladigan narsani chiqaradi, barcha matnni escape qiladi va har bir URL'ni qaytadan tekshiradi.

## Brauzerda

- Havola va rasm manzillarini schema tekshiradi, shuning uchun joylashtirilgan yoki yozilgan `javascript:` havolalar hujjatga hech qachon kirmaydi.
- `fromHTML()` va paste HTML'ni inert `<template>` ichida parse qiladi: hech qanday skript ishlamaydi va hech qanday rasm yuklanmaydi.
- Rasm yuklash sukut bo'yicha SVG'ni rad etadi.
- Videolar manzilni emas, provayder va id'ni saqlaydi: pleyer manzilini provayderlaringiz kodi yasaydi, shuning uchun hujjat boshqa saytni iframe'ga qo'ya olmaydi. CSP va PHP sanitizer uchun [Video](../recipes/video) sahifasiga qarang.

## Saqlangan hujjatlarni ko'rsatish

Serverda `toSafeHTML()`'ni afzal ko'ring. Agar klientda `toHTML()` bilan ko'rsatsangiz, saqlash paytida tekshirilgan hujjatlarni ko'rsating.
