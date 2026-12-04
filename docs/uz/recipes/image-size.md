---
source: c0cb9985
---

# Rasm o'lchami

Rasm node'i `width` va `height`'ni pikselda saqlaydi. Bu rasm ko'rsatiladigan o'lcham, faylning o'lchami emas: fayl hech qachon o'zgarmaydi. O'lchamni o'zgartirish faqat shu ikki sonni o'zgartiradi, shuning uchun har qanday upload va har qanday saqlangan hujjat bilan ishlaydi.

| Qanday | Kim uchun | Nima qiladi |
| --- | --- | --- |
| Tortish tutqichi (`imageResize()`) | sichqoncha, sensorli ekran, qalam | Tanlangan rasm burchagidagi nuqtani torting |
| Menyuda `resizeImage(scale)` | klaviatura va hamma uchun | Asl o'lcham, asl o'lchamning 75%, 50%, 25%'i |
| `updateImage({ width, height })` | o'z UI'ingiz | O'zingiz hisoblagan istalgan o'lcham |

## Kit bilan

Hech narsa qo'shish shart emas: `<Advanced>` / `mountAdvanced()` tortish tutqichini yoqadi, rasm tanlanganda esa toolbar'dagi Rasm tugmasi menyuga aylanadi:

- **Rasmni tahrirlash…** dialogni ochadi (manzil va alternativ matn).
- **Asl o'lcham**, **75%**, **50%**, **25%** rasmni asl o'lchamining shu qismiga keltiradi. Joriy o'lcham belgilangan bo'ladi; erkin tortishdan keyin hech biri belgilanmaydi.

Tugmaning accessible nomi joriy o'lchamni aytadi ("Rasm sozlamalari: 50%"). Rasm tanlanmagan bo'lsa, tugma avvalgidek rasm qo'shadi.

Menyuni qoldirib, tutqichni o'chirish uchun (masalan, o'lchamlar faqat tayyor variantlardan tanlansin desangiz) `imageResize: false` bering:

```tsx
<Advanced editor={editor} imageResize={false} />
```

Matnlar `Messages`'da (`imageOptions`, `imageOriginalSize`, `{percent}` bilan `imageScale`), `uz` va `ru`'ga tarjima qilingan.

## Tutqichni tortish

- Rasmni tanlang (ustiga bosing), keyin pastki burchagidagi nuqtani torting (o'ngdan chapga yoziladigan matnda pastki chap burchak). Nisbatlar saqlanadi.
- Rasm ko'rsatkich ortidan boradi; hujjat esa bir marta, qo'yib yuborilganda o'zgaradi. Bitta `Mod-z` butun o'zgarishni bekor qiladi.
- Kenglik `minWidth` (standart 32 piksel) bilan rasmning asl kengligi va muharrir kengligidan kichigi orasida qoladi, shuning uchun rasm hech qachon o'z pikselidan kattaroq cho'zilmaydi.
- Tortish paytida `Escape` uni bekor qiladi.
- Muharrir faqat o'qish uchun bo'lsa, tutqich ko'rinmaydi.

## Kit'siz

Muharrirga `imageResize()`'ni, o'z menyuingizga esa `resizeImage()` bilan o'lchamlarni qo'shing:

<<< @/snippets/l10n/uz/image-resize.ts

`resizeImage(scale)` asl o'lchamni yuklangan rasmdan o'qiydi, shuning uchun unga mount qilingan muharrir kerak: rasm tanlanmagan yoki hali yuklanayotgan bo'lsa, `false` qaytaradi (`editor.can()` ham yo'q deydi). `activeImageScale(editor)` joriy kenglikni asl kenglikning qismi sifatida, ikki xonagacha yaxlitlab (`0.5`), yoki `null` qaytaradi; joriy o'lchamni belgilash uchun uni o'z qiymatlaringiz bilan solishtiring.

Kit menyusidagidek klaviatura va ARIA bilan menyu:

::: code-group

<<< @/snippets/l10n/uz/image-size-menu-react.tsx [React]

<<< @/snippets/l10n/uz/ImageSizeMenu.vue [Vue]

:::

### Tutqich stili

`imageResize()` tanlangan rasmni shunday chiqaradi:

```html
<div class="writeon-image ProseMirror-selectednode" contenteditable="false">
  <img src="…" alt="…" width="400" height="300">
  <span class="writeon-image-handle" aria-hidden="true"></span>
</div>
```

Tortish paytida o'rovchida `data-resizing` bo'ladi. Kit'ning `style.css`'ida shu qoidalar bor; usiz o'zingiz yozing:

```css
.writeon-image { position: relative; width: fit-content; max-width: 100%; }
.writeon-image img { display: block; max-width: 100%; height: auto; }
.writeon-image-handle {
  display: none;
  position: absolute; inset-inline-end: -7px; bottom: -7px;
  width: 14px; height: 14px; border-radius: 50%;
  background: royalblue; cursor: nwse-resize;
  touch-action: none; /* sensorli ekranda scroll emas, tortish */
}
[contenteditable="true"] .ProseMirror-selectednode > .writeon-image-handle,
.writeon-image[data-resizing] > .writeon-image-handle { display: block; }
```

Tutqich screen reader'lardan yashirilgan (`aria-hidden`) va Tab bilan unga o'tilmaydi: fokus muharrirda qoladi. Shuning uchun klaviatura foydalanuvchilariga o'lchamlar menyuda kerak.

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
