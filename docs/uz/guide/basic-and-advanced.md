---
source: 335bb802
---

# Oddiy va kengaytirilgan

Ko'pchilik muharrirlarga faqat asosiy imkoniyatlar kerak. Vazifalar ro'yxati, kod bloklari, rasmlar, jadvallar va mention'lar (eslatmalar) **kengaytirilgan** imkoniyatlar bo'lib, `@writeon/advanced`'da joylashgan.

Kengaytirilgan qism ikkiga bo'lingan, shuning uchun undan foydalanilmaguncha hech narsa talab qilmaydi:

| Qism                                                    | Paket                       | Yuklanishi                  |
| ------------------------------------------------------- | --------------------------- | --------------------------- |
| Node turlari (schema)                                   | `@writeon/advanced/schema` | Oldindan, taxminan 2 KB     |
| Xatti-harakat (qisqartmalar, jadval tahrirlash, yuklashlar) | `@writeon/advanced`        | Kerak bo'lganda             |

Schema doim mavjud bo'lgani uchun har bir hujjat, hatto jadvalli hujjat ham, xatti-harakat yuklanmasidan oldin to'g'ri ochiladi va ko'rinadi.

<<< @/snippets/l10n/uz/advanced.ts

`editor.extend()` ishlab turgan muharrirga xatti-harakat qo'shadi va hujjat, undo tarixi hamda belgilangan joyni saqlab qoladi. Allaqachon qo'shilgan extension'lar (kengaytmalar) o'tkazib yuboriladi, shuning uchun uni ikki marta chaqirish zarar qilmaydi.

Kechiktirib yuklash (lazy loading) kerak bo'lmasa, hammasini oldindan bering:

```ts
import { advanced, advancedSchema } from '@writeon/advanced'

createEditor({ extensions: [...basic(), advancedSchema(), ...advanced()], label: 'Notes' })
```

## Kengaytirilgan qism nimalar qo'shadi

| Imkoniyat          | Command'lar                                        | Izoh                                                    |
| ------------------ | -------------------------------------------------- | ------------------------------------------------------- |
| Vazifalar ro'yxati | `toggleTaskList()`, `toggleTaskChecked()`          | `Mod-Shift-9`, `[ ] ` input rule                        |
| Kod bloklari       | `toggleCodeBlock()`, `setCodeBlockLanguage()`      | `Mod-Alt-c`, ` ``` ` input rule                         |
| Rasmlar            | `insertImage()`, `updateImage()`, `uploadImages()`, `resizeImage()` | drop, paste va progress uchun `imageUpload()`; o'lcham tutqichlari uchun `imageResize()` ([Rasm o'lchami](../recipes/image-size)) |
| Jadvallar          | `insertTable()`, `addRowAfter()`, `mergeCells()`…  | Sukut bo'yicha sarlavha qatori bor; Tab kataklar orasida yuradi |
| Mention'lar        | `insertMention({ id, label })`                     | Taklif menyusi bilan birga ishlating                    |

## Shrift, rang va tekislash

`@writeon/advanced/formatting` (taxminan 2 KB, schema kabi oldindan yuklanadi) dizayningiz ruxsat bergan qiymatlar bilan sozlanadigan uchta extension qo'shadi:

| Extension | Nima saqlanadi | HTML'da |
| --- | --- | --- |
| `fontFamily({ fonts })` | `{ font: 'inter' }` mark'i, shuning uchun bitta paragrafda bir nechta shrift bo'lishi mumkin | `<span data-font style="font-family: …">` |
| `textColor({ colors })` | `{ color: 'brand' }` mark'i | `<span data-color style="color: …">` |
| `textAlign()` | paragraf va sarlavhalarda `align` (`null` = chap) | `style="text-align: …"`; `Mod-Shift-l/e/r/j` |

<<< @/snippets/l10n/uz/formatting.ts

- **Faqat id saqlanadi.** Sozlanmagan id schema'ga mos kelmaydi, shuning uchun `validate()` uni olib tashlaydi, `toHTML()` esa faqat `text-align`, `font-family` va `color`'ni qat'iy qiymatlar bilan yozadi.
- **Joylashtirilgan matnda** `font-family` sizning shriftlaringizdan biri bilan boshlansa shrift, rang aynan sizniki bo'lsa rang, tekislash esa doim saqlanadi.
- **Kontrast:** rang fonda (`background`, sukut bo'yicha oq) 4.5:1 dan past bo'lsa, `textColor()` ishlab chiqish paytida ogohlantiradi.
- **Markdown**'da shrift va rang yo'q: `toMarkdown()` matnni ularsiz saqlaydi.
- **Standart kit ular uchun menyularni** toolbar'da ko'rsatadi: [Shrift, rang va tekislash menyulari](./kit#shrift-rang-va-tekislash-menyulari) sahifasiga qarang.
- O'z menyularingiz uchun: `fontFamilies(editor)` va `textColors(editor)` sozlangan shrift va ranglarni tartib bilan beradi, `activeFontFamily(editor)` va `activeTextColor(editor)` joriy id'ni, `activeTextAlign(editor)` tekislashni beradi, `canAlignText(editor)` esa `textAlign()` bor-yo'qligini aytadi.

### Rasm manzillari

Rasmning `src`'ini schema tekshiradi: faqat `http(s)` yoki nisbiy URL'lar. `data:` URL'lar rad etiladi, agar `advancedSchema({ image: { dataUrls: true } })` bilan raster rasmlarga ruxsat bermasangiz. SVG hech qachon ruxsat etilmaydi, chunki domeningizdan berilgan SVG skript ishga tushirishi mumkin.

### Alt matn

Rasmning `alt`'i kimdir uni tavsiflamaguncha `null` bo'ladi (elementga `data-alt-missing` qo'yiladi, shunda maslahat ko'rsatishingiz mumkin), bezak sifatida belgilansa esa `""` bo'ladi. Kit'ning rasm dialogi shu ikkisidan birini talab qiladi.
