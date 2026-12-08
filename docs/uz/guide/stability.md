---
source: 12fe764c
---

# Barqarorlik

1.0'dan boshlab Writeon [semantik versiyalash](https://semver.org)ga amal qiladi: patch tuzatadi, minor qo'shadi, faqat major buzadi. Bu sahifa nima buzuvchi o'zgarish hisoblanishini aytadi.

Versiya `major.minor.patch` ko'rinishida bo'ladi. `1.1.0`'dan keyingi reliz faqat tuzatsa `1.1.1`, biror narsa qo'shsa `1.2.0`, biror narsani buzsa `2.0.0` bo'ladi. `npm install @writeon/core` `package.json`'ga `"^1.1.0"` yozadi: yangilanishlar har bir `1.x` relizini oladi, lekin hech qachon `2.0.0`'ni emas, shuning uchun yangilanish kodingizni buzmaydi.

::: warning 1.0'gacha
0.x'da minor reliz hali API'ni buzishi mumkin; uning changelog'i qanday yangilashni aytadi. Saqlangan hujjatlar bundan mustasno: quyidagi va'da 0.1.0'dan beri amal qiladi.
:::

## Saqlangan hujjatlar

**Har bir 1.x reliz 0.1.0'dan beri saqlangan har bir hujjatni o'qiydi.** Writeon yangilanishi uchun bazangizni qayta yozishingiz shart emas.

- Hujjat o'z format versiyasini (`schemaVersion`) saqlaydi. Format o'zgarganda reliz migratsiya bilan chiqadi, `createEditor()` va `validate()` uni yuklashda qo'llaydi. Yangilangan ko'rinishni saqlash uchun `migrateDoc()`'ni o'zingiz chaqiring.
- Eski reliz yangi relizning hujjatini qisman yuklamaydi, aniq xato bilan rad etadi.
- Va'dani test ushlab turadi: 0.1.0'dan beri chiqqan relizlar saqlagan, har bir node, mark va atributi bor hujjatlar har relizda yuklanishi, strict rejimda `validate()`'dan o'tishi va har bir 1.x relizda o'sha HTML'ga render bo'lishi shart. O'sha relizlar yozgan HTML (`<writeon-editor>` bor forma saqlaydigan narsa) o'sha hujjatga qaytib o'qilishi shart.

## Semver nimani qamraydi

- **TypeScript API**: paket kirish nuqtalari (`@writeon/core`, `@writeon/advanced/schema`, …) eksport qiladigan hamma narsa. Repozitoriy uni [`api/`](https://github.com/writeon-editor/writeon/tree/main/api) ichida matn sifatida saqlaydi, uni o'zgartirgan pull request o'zgarishni o'sha yerda ko'rsatadi.
- **Hujjat formati**: `DocJSON`, node, mark va atribut nomlari va har bir qiymatning ma'nosi.
- **`toHTML()` va `toSafeHTML()` HTML'i**: ular hujjat uchun yozadigan elementlar, atributlar va klasslar. Minor reliz atribut qo'shishi mumkin, olib tashlamaydi va nomini o'zgartirmaydi. `fromHTML()` har bir oldingi 1.x yozganini o'qiydi.
- **Kit'ning stil ilgaklari**: `--writeon-*` CSS o'zgaruvchilari, `.writeon-root`, `.writeon-content` va `data-theme`.
- **`<writeon-editor>`**: teg nomi, atributlari, xossalari va hodisalari, forma bilan nima yuborishi.
- **`validate()` xato kodlari** (`unknown-node`, `unsafe-url`, …). Xabarlar odamlar uchun va o'zgarishi mumkin.

## Minor relizdagi turlar

Minor reliz TypeScript API'ga faqat qo'shadi, lekin "qo'shish"ning kodingiz sezishi mumkin bo'lgan bir necha ko'rinishi bor:

- **Yangi ixtiyoriy parametrlar va yangi eksportlar.** Hech narsa qilish shart emas.
- **Writeon beradigan obyektlardagi yangi maydonlar** (snapshot, natija, menyu holati). Hech narsa qilish shart emas.
- **Siz beradigan turdagi yangi qiymatlar**, masalan yangi `IconName` yoki `TextAlignment`. Qiymat beradigan kod ishlashda davom etadi. Har bir qiymatni sanab chiqadigan `switch` yoki `Record<TextAlignment, …>` yangi qiymatni ko'rsatuvchi tur xatosini oladi: unga tarmoq qo'shing.
- **`Messages`'dagi yangi UI matnlari.** To'liq `Messages` deb tiplangan tarjimada yangi matnlar yetishmay qoladi. O'rniga inglizchadan boshlang (`{ ...en, … }`, [Tarjimalar](./accessibility#tarjimalar)ga qarang), yangi matnlar tarjima qilguningizcha inglizcha ko'rinadi.

## Nimani qamramaydi

- **`editor.pm`**, ProseMirror view va state. U ProseMirror'ning o'z relizlariga ergashadi.
- **Hujjatida `@experimental` deb belgilangan har narsa**, hozir `@writeon/advanced/embed`. Minor'da o'zgarishi mumkin; changelog buni aytadi. Saqlangan hujjatlar baribir qamrab olinadi.
- **`@internal` deb belgilangan har narsa**, va paket kirish nuqtalari o'rniga uning ichidagi fayllarni import qilish (`@writeon/core/dist/…`).
- **Tahrirlash UI'ining markup'i**: toolbar, menyular va popover'lar, yuqoridagi stil ilgaklaridan tashqari. Ularni CSS o'zgaruvchilari orqali stillang.
- **Bug tuzatishlar.** Xatti-harakat hujjatga mos kelmasa, patch xatti-harakatni tuzatadi, hatto qaysidir kod unga tayangan bo'lsa ham.

## Eskirgan API'lar

Minor reliz API'ni eskirgan (deprecated) deb belgilashi mumkin; uni eng erta keyingi major olib tashlaydi. Eskirgan API:

- o'rniga nima ishlatish kerakligi bilan `@deprecated` deb belgilanadi, shuning uchun muharriringiz uni chizib ko'rsatadi;
- birinchi ishlatilganda konsolda bir marta ogohlantiradi;
- uni eskirgan deb belgilagan relizning changelog'ida va major'ning yangilash qo'llanmasida sanaladi.

## Versiyalar va qo'llab-quvvatlash

- **Barcha paketlar uchun bitta versiya.** Har bir `@writeon/*` paketi birga, bir xil versiya raqami bilan chiqadi; har biridan bir xil versiyani ishlating.
- **Har bir versiyada nima o'zgargani** [Relizlar](../releases) sahifasida (buzuvchi o'zgarishlar, eskirganlar, yangi imkoniyatlar, tuzatishlar); misollar bilan asosiylari [Nima yangi](./whats-new) sahifasida. Har bir major'ning o'tish qo'llanmasi bor.
- **Oxirgi major barcha tuzatishlarni oladi.** Yangi major chiqqanda, oldingisi yana 6 oy faqat xavfsizlik tuzatishlarini oladi, keyin hech narsa olmaydi. 0.x endi qo'llab-quvvatlanmaydi.
- **Reliz nomzodlari** (masalan, `2.0.0-rc.0`) npm'da `rc` tegi bilan chiqadi, shuning uchun `npm install` ularni o'rnatmaydi.

## Brauzerlar

Writeon so'nggi ikki yilda chiqqan brauzerlarni qo'llab-quvvatlaydi: Chrome, Edge, Firefox va Safari, desktop, Android va iOS'da. Har bir o'zgarish end-to-end testlarni joriy Chromium, Firefox va WebKit'da, hamda emulyatsiya qilingan Android va iPhone ekranlarida o'tkazadi.

`<writeon-editor>`'ga form-associated custom element'lar kerak: Chrome va Edge 77, Firefox 98, Safari 16.4 yoki undan yangi.

Hali ikki yil ichidagi brauzerni qo'llashni to'xtatish buzuvchi o'zgarish.

## Node.js

`@writeon/html`, `@writeon/markdown` va `@writeon/server` serverda DOM'siz, Node.js'ning qo'llab-quvvatlanadigan LTS versiyalarida ishlaydi: 22, 24 va 26, hammasi har o'zgarishda testlanadi. Paketlar faqat ES modullar: ularni `import` bilan yuklang.

Writeon'ning major relizi umri tugagan Node.js versiyasini qo'llashni to'xtatishi mumkin.
