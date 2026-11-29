---
source: 8906871d
---

# Oddiy va kengaytirilgan

Ko'pchilik muharrirlarga faqat asosiy imkoniyatlar kerak. Vazifalar ro'yxati, kod bloklari, rasmlar, jadvallar va mention'lar (eslatmalar) **kengaytirilgan** imkoniyatlar bo'lib, `@mfsv-rte/advanced`'da joylashgan.

Kengaytirilgan qism ikkiga bo'lingan, shuning uchun undan foydalanilmaguncha hech narsa talab qilmaydi:

| Qism                                                    | Paket                       | Yuklanishi                  |
| ------------------------------------------------------- | --------------------------- | --------------------------- |
| Node turlari (schema)                                   | `@mfsv-rte/advanced/schema` | Oldindan, taxminan 2 KB     |
| Xatti-harakat (qisqartmalar, jadval tahrirlash, yuklashlar) | `@mfsv-rte/advanced`        | Kerak bo'lganda             |

Schema doim mavjud bo'lgani uchun har bir hujjat, hatto jadvalli hujjat ham, xatti-harakat yuklanmasidan oldin to'g'ri ochiladi va ko'rinadi.

<<< @/snippets/l10n/uz/advanced.ts

`editor.enable()` ishlab turgan muharrirga xatti-harakat qo'shadi va hujjat, undo tarixi hamda belgilangan joyni saqlab qoladi. Allaqachon qo'shilgan extension'lar (kengaytmalar) o'tkazib yuboriladi, shuning uchun uni ikki marta chaqirish zarar qilmaydi.

Kechiktirib yuklash (lazy loading) kerak bo'lmasa, hammasini oldindan bering:

```ts
import { advanced, advancedSchema } from '@mfsv-rte/advanced'

createEditor({ extensions: [...basic(), advancedSchema(), ...advanced()], label: 'Notes' })
```

## Kengaytirilgan qism nimalar qo'shadi

| Imkoniyat          | Command'lar                                        | Izoh                                                    |
| ------------------ | -------------------------------------------------- | ------------------------------------------------------- |
| Vazifalar ro'yxati | `toggleTaskList()`, `toggleTaskChecked()`          | `Mod-Shift-9`, `[ ] ` input rule                        |
| Kod bloklari       | `toggleCodeBlock()`, `setCodeBlockLanguage()`      | `Mod-Alt-c`, ` ``` ` input rule                         |
| Rasmlar            | `insertImage()`, `updateImage()`, `uploadImages()` | drop, paste va progress uchun `imageUpload()`           |
| Jadvallar          | `insertTable()`, `addRowAfter()`, `mergeCells()`…  | Sukut bo'yicha sarlavha qatori bor; Tab kataklar orasida yuradi |
| Mention'lar        | `insertMention({ id, label })`                     | Taklif menyusi bilan birga ishlating                    |

### Rasm manzillari

Rasmning `src`'ini schema tekshiradi: faqat `http(s)` yoki nisbiy URL'lar. `data:` URL'lar rad etiladi, agar `advancedSchema({ image: { dataUrls: true } })` bilan raster rasmlarga ruxsat bermasangiz. SVG hech qachon ruxsat etilmaydi, chunki domeningizdan berilgan SVG skript ishga tushirishi mumkin.

### Alt matn

Rasmning `alt`'i kimdir uni tavsiflamaguncha `null` bo'ladi (elementga `data-alt-missing` qo'yiladi, shunda maslahat ko'rsatishingiz mumkin), bezak sifatida belgilansa esa `""` bo'ladi. Kit'ning rasm dialogi shu ikkisidan birini talab qiladi.
