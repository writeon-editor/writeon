---
source: d5bbecb8
---

# Nima yangi

Har bir minor va major versiyaning asosiy yangiliklari, eng yangisi birinchi. Har bir o'zgarish, tuzatishlar bilan birga, [Relizlar](../releases) sahifasida.

## 1.0

[Barqarorlik va'dasi](./stability) qamrab oladigan birinchi reliz: bundan buyon API'ni faqat major versiya buzadi, har bir 1.x esa 0.1.0'dan beri saqlangan har bir hujjatni o'qiydi. 0.x'dan o'tayotgan bo'lsangiz: [1.0 ga o'tish](./upgrade-1).

### Barcha paketlar uchun bitta versiya

Barcha `@writeon/*` paketlari birga, bitta versiya raqami bilan chiqadi. Har biridan bir xil versiyani o'rnating; `@writeon/kit@1.2.0` `@writeon/core@1.2.0` bilan ishlaydi.

### Bitta prefiks: `writeon-`

Klasslar, CSS o'zgaruvchilari, data atributlari va id'lar `writeon-` ishlatadi (`.writeon-root`, `--writeon-color-accent`). 0.x saqlagan HTML baribir yuklanadi.

### Hujjatning oddiy matni

`editor.getText()` matnni bloklar orasida bo'sh qator bilan qaytaradi, masalan so'zlarni sanash uchun:

```ts
const words = editor.getText().split(/\s+/).filter(Boolean).length
```

### HTML'ni boshqa editordan ko'chirish

`inspectHTML()` HTML'ni `fromHTML()` kabi o'qiydi va hujjat saqlamaydigan narsalarni ro'yxat qiladi: teglar, atributlar va stillar. Uni almashtirishdan oldin saqlangan kontent ustidan ishga tushiring; butun yo'l [Mavjud HTML'ni ko'chirish](../recipes/existing-html) sahifasida.

```ts
const { doc, dropped } = inspectHTML(row.body, { extensions })
// [{ kind: 'element', name: 'iframe', count: 1, textKept: false }, …]
```

### Ikki tomonga tekislangan matn

`textAlign()` endi ikki tomonga ham tekislaydi: `setTextAlign('justify')`, `Mod-Shift-j` va qo'yilgan yoki saqlangan HTML'dagi `text-align: justify`.

### Aniqroq API'lar

- `editor.extend()` ishlab turgan editorga extension qo'shadi (avval `enable()` edi).
- `activeTextAlign(editor)`, `activeFontFamily(editor)`, `activeTextColor(editor)`, `embedKinds(editor)` va `selectedEmbed(editor)` editorni qabul qiladi.
- `HeadingLevel` (`1` dan `6` gacha) sarlavha darajalarini tiplaydi; `@writeon/ui`'dagi `formatMessage()` xabar shablonlarini to'ldiradi.
- `<writeon-editor>`'da `<textarea>` kabi `disabled`, `readOnly`, `required` va `labels` bor, o'qimaydigan `value` atributi berilsa ogohlantiradi.
- Ruxsat etilgan havola protokollari extension'laringizdagi `link()`'dan olinadi, `validate()` va `toSafeHTML()`'da ham.
