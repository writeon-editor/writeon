---
source: 4ac94084
---

# Rasm o'lchami

Rasm node'i `width` va `height`'ni pikselda saqlaydi. Bu rasm ko'rsatiladigan o'lcham, faylning o'lchami emas: fayl hech qachon o'zgarmaydi. O'lchamni o'zgartirish faqat shu ikki sonni o'zgartiradi, shuning uchun har qanday upload va har qanday saqlangan hujjat bilan ishlaydi.

| Qanday | Kim uchun | Nima qiladi |
| --- | --- | --- |
| Tutqichlar (`imageResize()`) | sichqoncha, sensorli ekran, qalam | Tanlangan rasmning burchagi yoki yonini torting |
| Menyuda `resizeImage(scale)` | klaviatura va hamma uchun | Asl o'lcham, asl o'lchamning 75%, 50%, 25%'i |
| `updateImage({ width, height })` | o'z UI'ingiz | O'zingiz hisoblagan istalgan o'lcham |

## Kit bilan

Hech narsa qo'shish shart emas: `<Advanced>` / `mountAdvanced()` tutqichlarni yoqadi, rasm tanlanganda esa toolbar'dagi Rasm tugmasi menyuga aylanadi:

- **Rasmni tahrirlash…** dialogni ochadi (manzil va alternativ matn).
- **Asl o'lcham**, **75%**, **50%**, **25%** rasmni asl o'lchamining shu qismiga keltiradi. Joriy o'lcham belgilangan bo'ladi; erkin tortishdan keyin hech biri belgilanmaydi.

Tugmaning accessible nomi joriy o'lchamni aytadi ("Rasm sozlamalari: 50%"). Rasm tanlanmagan bo'lsa, tugma avvalgidek rasm qo'shadi.

**Rasm toolbar'i.** Tanlangan rasm tepasida kichik toolbar ham chiqadi (tepada joy bo'lmasa, pastida): **Rasmni tahrirlash…** (qalam), **Asl o'lcham**, **75%**, **50%**, **25%** (joriysi bosilgan) va **Rasmni o'chirish** (savat).

- Tutqich tortilayotganda yashirinadi, qo'yib yuborilganda yangi o'lchamga moslab qaytadi.
- **Klaviatura:** `Alt-F10` fokusni unga o'tkazadi, strelkalar tugmalar orasida yuradi, `Escape` muharrirga qaytaradi, rasm tanlangan holda qoladi. Screen reader'lar uni "Rasm sozlamalari" nomli toolbar deb eshitadi.
- Sensorli ekranlarda ham chiqadi (matn bubble'i chiqmaydi: telefonlarda belgilangan matn uchun o'z menyusi bor).
- `imageToolbar: false` uni olib tashlaydi.

Menyuni qoldirib, tutqichlarni o'chirish uchun (masalan, o'lchamlar faqat tayyor variantlardan tanlansin desangiz) `imageResize: false` bering:

::: code-group

```tsx [React]
<Advanced editor={editor} imageResize={false} />
```

```vue [Vue]
<Advanced :editor="editor" :imageResize="false" />
```

:::

Matnlar `Messages`'da (`imageOptions`, `imageOriginalSize`, `{percent}` bilan `imageScale`, `imageDelete`), `uz` va `ru`'ga tarjima qilingan.

## Tutqichlarni tortish

Rasmni tanlang (ustiga bosing): har bir burchakda va chap/o'ng yonida tutqich chiqadi.

- **Istalgan tutqich nisbatni saqlab o'lchamni o'zgartiradi.** Tashqariga tortsangiz rasm kengayadi, ichkariga tortsangiz torayadi. Burchak ko'rsatkich qaysi yo'nalishda (gorizontal yoki vertikal) ko'proq siljigan bo'lsa, o'shanga ergashadi; yon tutqich gorizontal siljishga ergashadi.
- **Tortayotganda o'lcham ko'rinadi:** "320 × 240 · 80%" (piksel va rasm asl kengligining qismi).
- **Magnit:** asl o'lchamga, uning 75%, 50%, 25%'iga va muharrir kengligiga 8 pikselgacha yaqinlashganda yopishadi. Erkin tortish uchun `Alt`'ni (Mac'da `Option`) bosib turing.
- **Tutqichni ikki marta bosish** asl o'lchamga qaytaradi.
- Rasm ko'rsatkich ortidan boradi; hujjat esa bir marta, qo'yib yuborilganda o'zgaradi. Bitta `Mod-z` butun o'zgarishni bekor qiladi. Tortish paytida `Escape` uni bekor qiladi.
- Kenglik `minWidth` (standart 32 piksel) bilan rasmning asl kengligi va muharrir kengligidan kichigi orasida qoladi, shuning uchun rasm hech qachon o'z pikselidan kattaroq cho'zilmaydi.
- Muharrir faqat o'qish uchun bo'lsa, tutqichlar ko'rinmaydi.

## Kit'siz

Muharrirga `imageResize()`'ni, o'z menyuingizga esa `resizeImage()` bilan o'lchamlarni qo'shing:

<<< @/snippets/l10n/uz/image-resize.ts

`resizeImage(scale)` asl o'lchamni yuklangan rasmdan o'qiydi, shuning uchun unga mount qilingan muharrir kerak: rasm tanlanmagan yoki hali yuklanayotgan bo'lsa, `false` qaytaradi (`editor.can()` ham yo'q deydi). `activeImageScale(editor)` joriy kenglikni asl kenglikning qismi sifatida, ikki xonagacha yaxlitlab (`0.5`), yoki `null` qaytaradi; joriy o'lchamni belgilash uchun uni o'z qiymatlaringiz bilan solishtiring.

Kit menyusidagidek klaviatura va ARIA bilan menyu:

::: code-group

<<< @/snippets/l10n/uz/image-size-menu-react.tsx [React]

<<< @/snippets/l10n/uz/ImageSizeMenu.vue [Vue]

:::

Kit'dagidek rasm yonidagi toolbar — bu rasm node'i uchun bubble: `createBubbleMenu(editor, { node: 'image' })` (React va Vue'da `useBubbleMenu(editor, { node: 'image' })`). U rasm tanlanganda ochiladi, `reference`'i joylashtirish kodingiz uchun rasmning chegarasi, `Alt-F10` va `Escape` esa matn bubble'idagidek ishlaydi. Ichiga `resizeImage()` elementlari bilan `createToolbar()` qo'ying.

### Tutqichlar stili

`imageResize()` tanlangan rasmni shunday chiqaradi:

```html
<div class="writeon-image ProseMirror-selectednode" contenteditable="false">
  <img src="…" alt="…" width="400" height="300">
  <span class="writeon-image-size" aria-hidden="true">320 × 240 · 80%</span>
  <span class="writeon-image-handle" data-handle="nw" aria-hidden="true"></span>
  <!-- ne, sw, se (burchaklar), w, e (yonlar) -->
</div>
```

Tortish paytida o'rovchida `data-resizing` bo'ladi (qiymati tutqich nomi: `se`, `w`…). Kit'ning `style.css`'ida shu qoidalar bor; usiz o'zingiz yozing:

```css
.writeon-image { position: relative; width: fit-content; max-width: 100%; }
.writeon-image img { display: block; max-width: 100%; height: auto; }
.writeon-image-handle {
  display: none;
  position: absolute; width: 14px; height: 14px; border-radius: 50%;
  background: royalblue;
  touch-action: none; /* sensorli ekranda scroll emas, tortish */
}
.writeon-image-handle[data-handle="nw"] { top: -7px; left: -7px; cursor: nwse-resize; }
.writeon-image-handle[data-handle="ne"] { top: -7px; right: -7px; cursor: nesw-resize; }
.writeon-image-handle[data-handle="sw"] { bottom: -7px; left: -7px; cursor: nesw-resize; }
.writeon-image-handle[data-handle="se"] { bottom: -7px; right: -7px; cursor: nwse-resize; }
.writeon-image-handle:is([data-handle="w"], [data-handle="e"]) {
  top: 50%; width: 8px; height: 32px; transform: translateY(-50%); cursor: ew-resize;
}
.writeon-image-handle[data-handle="w"] { left: -4px; }
.writeon-image-handle[data-handle="e"] { right: -4px; }
[contenteditable="true"] .ProseMirror-selectednode > .writeon-image-handle,
.writeon-image[data-resizing] > .writeon-image-handle { display: block; }

.writeon-image-size {
  display: none;
  position: absolute; top: 8px; right: 8px; padding: 2px 8px;
  background: rgb(0 0 0 / 0.75); color: #fff; font-size: 12px;
  pointer-events: none;
}
.writeon-image[data-resizing] > .writeon-image-size { display: block; }
```

Tutqichlar va o'lcham screen reader'lardan yashirilgan (`aria-hidden`) va Tab bilan ularga o'tilmaydi: fokus muharrirda qoladi. Shuning uchun klaviatura foydalanuvchilariga o'lchamlar menyuda kerak.

## Saytingizda ham shu o'lcham

HTML'da o'lcham atributlar sifatida turadi, o'zgartirishdan oldingidek:

```html
<img src="/uploads/cat.png" alt="A cat" width="200" height="150">
```

Shular tufayli brauzer rasm yuklanmasdan oldin joy ajratadi va sahifa sakramaydi. Hujjatlarni ko'rsatadigan joyga shu CSS'ni qo'shing, shunda keng rasm telefon ekraniga ham sig'adi va nisbatini saqlaydi:

```css
.article img { max-width: 100%; height: auto; }
```

`height: auto`'siz `max-width` toraytirgan rasm `height` atributini saqlab qoladi va siqilgan ko'rinadi.

Serverda `validate()` `width` va `height`'ni 1 dan 20000 gacha butun son (yoki `null`) sifatida qabul qiladi, boshqasini esa `removed`'da (`invalid-attr`) xabar qiladi. [Web komponent](../guide/element#xavfsizlik-serverda-tozalang) sahifasidagi PHP sanitizer sozlamasi ikkala atributni ham `<img>`'da saqlaydi.
