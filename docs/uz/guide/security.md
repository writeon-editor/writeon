---
source: c9a830f7
---

# Xavfsizlik

**Backend muharrir natijasiga hech qachon ishonmaydi.** Brauzer yuborgan har qanday narsani soxtalashtirish mumkin; u umuman muharrirdan kelmagan bo'lishi ham mumkin. Hujjatni saqlashdan oldin tekshiring, saqlangan hujjatlarni esa faqat schema (sxema) ruxsat bergan narsani chiqaradigan funksiya bilan ko'rsating.

Nega: muharrir o'quvchining brauzerida ishlaydi, brauzer esa uning nazoratida. Brauzerning dasturchi vositalari yoki `curl` kabi vosita bilan istalgan kishi saqlash manzilingizga istalgan JSON yoki HTML yubora oladi. Uni shundayligicha saqlab, boshqa odamlarga ko'rsatsangiz, ichidagi `javascript:` havola yoki `<script>` ularning brauzerida ishga tushadi. Bu hujum cross-site scripting (XSS) deyiladi.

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

### Sinab ko'ring {#try-it}

Pastdagi body muharrirda yaratilmagan: unda `javascript:` havola, schema bilmaydigan `spy` mark'i va `script` node'i bor.

- **strip** rejimida natija `ok: true`: `removed` har bir muammoni sanab beradi, hujjatda esa faqat ruxsat etilgan matn va mark'lar qoladi.
- **strict** rejimida xuddi shu body o'sha ro'yxat bilan `errors`'da rad etiladi. Serveringiz `422` qaytaradi va hech narsa saqlamaydi.
- JSON'ni buzing (qavsni o'chiring) va **validate()**'ni bosing: haqiqiy server `validate()`'ni chaqirishdan oldin `400` qaytaradi.

<Demo name="validate">

<<< @/snippets/l10n/uz/demo-validate.ts

</Demo>

## Brauzerda

- Havola va rasm manzillarini schema tekshiradi, shuning uchun joylashtirilgan yoki yozilgan `javascript:` havolalar hujjatga hech qachon kirmaydi.
- `fromHTML()` va paste HTML'ni inert `<template>` ichida parse qiladi: hech qanday skript ishlamaydi va hech qanday rasm yuklanmaydi.
- Rasm yuklash sukut bo'yicha SVG'ni rad etadi.
- Videolar manzilni emas, provayder va id'ni saqlaydi: pleyer manzilini provayderlaringiz kodi yasaydi, shuning uchun hujjat boshqa saytni iframe'ga qo'ya olmaydi. CSP va PHP sanitizer uchun [Video](../recipes/video) sahifasiga qarang.

## Saqlangan hujjatlarni ko'rsatish

Serverda `toSafeHTML()`'ni afzal ko'ring. Agar klientda `toHTML()` bilan ko'rsatsangiz, saqlash paytida tekshirilgan hujjatlarni ko'rsating.
