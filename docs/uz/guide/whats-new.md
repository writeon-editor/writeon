---
source: e69f30a3
---

# Nima yangi

Har bir minor va major versiyaning asosiy yangiliklari, eng yangisi birinchi. Har bir o'zgarish, tuzatishlar bilan birga, [Relizlar](../releases) sahifasida.

## 1.1

1.1 dagi hamma narsa qo'shimcha: kodni o'zgartirish shart emas, oldin saqlangan hujjatlar esa avvalgidek ochiladi va ko'rinadi.

### Shrift, rang, fon rangi va tekislash menyulari {#font-colour-highlight-and-alignment-menus}

Formatlash extension'ini qo'shing, standart kit esa uning menyusini dizayningiz ruxsat bergan qiymatlar bilan toolbar'ga qo'yadi. Hujjatlar faqat id'larni (`"brand"`, `"serif"`) saqlaydi, hech qachon CSS emas.

```ts
import { fontFamily, highlight, textAlign, textColor } from '@writeon/advanced/formatting'

const extensions = [
  ...basic(),
  advancedSchema(),
  fontFamily({ fonts: [{ id: 'serif', label: 'Serif', css: 'Georgia, serif' }] }),
  textColor({ colors: [{ id: 'brand', label: 'Qizil', value: '#C00414' }] }),
  highlight(), // sariq, yashil, ko'k va pushti; Mod-Shift-h
  textAlign(), // Mod-Shift-l/e/r/j
]
```

Fon rangi (highlight) yangi: `<mark data-highlight>`, joylashtirilgan oddiy `<mark>` birinchi rangga aylanadi, u boshqa mark'larni o'rab turadi, shuning uchun ichidagi rangli matn o'z rangini saqlaydi. [Standart kit](./kit) va [Oddiy va kengaytirilgan](./basic-and-advanced) sahifalariga qarang, ikkalasida ham jonli misollar bor.

### Rasm o'lchami {#image-sizes}

Tanlangan rasmning burchagi yoki yonidagi tutqichni sudrab, nisbatini saqlagan holda o'lchamini o'zgartiring; u asl o'lchamning 100, 75, 50 va 25% ga yopishadi, bitta undo esa uni qaytaradi. Tanlangan rasm ustidagi toolbar (klaviaturadan `Alt-F10`) va kit'ning Rasm menyusi xuddi shu o'lchamlarni beradi. Koddan: `resizeImage(0.5)`. Faqat `width` va `height` o'zgaradi, shuning uchun HTML natija o'zgarmaydi. [Rasm o'lchami](../recipes/image-size) sahifasiga qarang.

### Videolar {#videos}

Yangi `@writeon/advanced/video`'dagi `video()` YouTube va Vimeo videolarini, `defineVideoProvider()` bilan esa o'z provayderlaringizni qo'shadi. Hujjat pleyer manzilini emas, faqat provayder va id'ni saqlaydi, shuning uchun hujjat boshqa saytni frame ichida ocha olmaydi:

```json
{ "type": "video", "attrs": { "provider": "youtube", "id": "aqz-KE-bpKQ", "title": "Big Buck Bunny", "start": null } }
```

Bo'sh qatorga yolg'iz joylashtirilgan havola videoga aylanadi. Kit Video tugmasi, `/video` buyrug'i, dialog va tanlangan video uchun toolbar qo'shadi. [Videolar](../recipes/video) sahifasida jonli misollar, CSP va tekshirilgan PHP sanitizer sozlamasi bor.

### Hujjatlarda jonli misollar {#live-examples-in-the-docs}

Qo'llanmaning ko'p sahifalarida endi sinab ko'rsa bo'ladigan misollar bor, kodi yonidagi tab'da: command'lar, saqlash, kit menyulari, headless toolbar, formadagi `<writeon-editor>`, soxta so'rovdagi `validate()` va boshqalar. Har biri ko'rsatilgan faylning o'zi va tiplari tekshiriladi.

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
