---
source: 853a6472
---

# Standart kit

`@writeon/kit` [headless controller'lar](./headless-ui) ustiga qurilgan tayyor UI (kit — tayyor to'plam): bitta CSS fayl, toolbar (asboblar paneli) va kengaytirilgan UI.

**Kit yoki headless?** Hozir ishlaydigan va tayyor ko'rinadigan muharrir kerak bo'lsa, kit'ni oling; ranglari, burchaklari va shriftini CSS o'zgaruvchilari bilan o'zgartirasiz ([Tema](#theme)). Tugma va menyular dizayn tizimingizdagi o'z komponentlaringiz bo'lishi kerak bo'lsa, [headless UI](./headless-ui)'ni oling. Kit xuddi shu controller'lardan foydalanadi, shuning uchun undan boshlab, keyin biror qismini almashtirishingiz mumkin.

<LiveEditor />

## Foydalanish

::: code-group

<<< @/snippets/l10n/uz/kit-react.tsx [React]

<<< @/snippets/l10n/uz/KitVue.vue [Vue]

<<< @/snippets/l10n/uz/kit-vanilla.ts [Vanilla]

:::

- `.writeon-root` ramka; `.writeon-content` hujjatni (sarlavhalar, ro'yxatlar, kod, jadvallar, vazifalar ro'yxati, rasmlar, mention'lar) Tailwind Typography'siz bezaydi.
- `<Toolbar>` / `mountToolbar()`: undo/redo, matn uslubi menyusi, mark'lar, ro'yxatlar, iqtibos, formatlashni tozalash, havola, maslahat oynalari (tooltip). Parametrlar: `messages`, `blockTypes`, `headingLevels`, `link`, `exclude`, `mobile`.
- `<Advanced>` / `mountAdvanced()` uchun muharrirda `advancedSchema()` bo'lishi kerak. U kengaytirilgan xatti-harakatni yoqadi va quyidagilarni qo'shadi:
  - toolbar'ga rasm, jadval, vazifalar ro'yxati va kod bloki tugmalari;
  - muharrirda tegishli extension'lar bo'lsa, shrift, matn rangi, fon rangi va tekislash menyulari ([pastga](#shrift-rang-va-tekislash-menyulari) qarang);
  - rasm dialogi, `upload` berilsa esa qurilmadan, sudrab tashlash (drop) va joylashtirish (paste) orqali yuklash;
  - `/` buyruqlar menyusi (`slash`), `@` mention'lar (`mentions`) va belgilangan matn ustidagi bubble menyu (`bubble`).

Uning kodi alohida chunk bo'lib, mount qilingandan keyin yuklanadi.

## Shrift, rang va tekislash menyulari

Muharrirga [`@writeon/advanced/formatting`](./basic-and-advanced#shrift-rang-va-tekislash)'dan formatlash extension'ini qo'shing, `<Advanced>` uning menyusini toolbar'ga qo'yadi. Boshqa hech narsa ulash shart emas: menyu shrift va ranglarni extension'dan o'qiydi, shuning uchun toolbar va hujjatlar doim mos keladi.

| Menyu | Muharrirda bo'lsa chiqadi | Tugma ko'rsatadi |
| --- | --- | --- |
| Shrift | `fontFamily({ fonts })` | belgilangan joydagi shrift, accessible nomida ("Shrift: Serif") |
| Matn rangi | `textColor({ colors })` | harf tagidagi chiziq, belgilangan joydagi rangda |
| Fon rangi | `highlight()` | marker ikonkasi, belgilangan joydagi fon rangi ustida |
| Tekislash | `textAlign()` | belgilangan joydagi tekislash ikonkasi |

::: code-group

<<< @/snippets/l10n/uz/kit-formatting.tsx [React]

<<< @/snippets/l10n/uz/KitFormatting.vue [Vue]

:::

Xuddi shu narsa oddiy JavaScript'da, ishlab turibdi: matnni belgilang va toolbar'dagi menyularni oching.

<Demo name="kit-formatting">

<<< @/snippets/l10n/uz/demo-kit-formatting.ts

</Demo>

Foydalanuvchi nima oladi:

- **Shrift, Matn rangi va Fon rangi** belgilangan matnga yoki keyin yoziladiganiga qo'llanadi. Birinchi tanlov, "Standart shrift" / "Standart rang" / "Fonsiz", uni olib tashlaydi. Har bir rang nomi yonida namunasi (swatch) bor. `Mod-Shift-h` menyusiz birinchi fon rangini qo'yadi, yana bosilsa olib tashlaydi.
- **Fon rangi nomlari:** `colors`'siz `highlight()`'da sariq, yashil, moviy va pushti bor, nomlari inglizcha. Tarjima qilingan kit bilan `colors`'ni o'z tilingizdagi nomlar bilan bering, yuqoridagi misoldagidek.
- **Tekislash** belgilangan paragraf va sarlavhalarga qo'llanadi: chapga, markazga, o'ngga yoki ikki tomonga. `Mod-Shift-l`, `Mod-Shift-e`, `Mod-Shift-r` va `Mod-Shift-j` tez tugmalari menyusiz shuni qiladi.
- **Belgilangan tanlov — joriy holat.** Aralash belgilashda (ikki xil rang) standart tanlov belgilanadi; rang tanlansa, hammasi shu rangga bo'yaladi.
- **Klaviatura:** menyular toolbar'ning strelka bilan navigatsiyasiga kiradi. `Enter`, `Space` yoki `ArrowDown` menyuni belgilangan tanlovda ochadi, strelkalar yuradi, harf nomga sakraydi, `Enter` qo'llaydi, `Escape` tugmaga qaytib yopadi.
- **Ekran o'quvchilar** menyu nomi va joriy tanlovni ("Matn rangi: Qizil"), har bir tanlovni esa belgilangan yoki yo'qligini eshittiradi. Shuning uchun rang nomlari `#C00414` emas, so'z bo'lishi kerak ("Qizil", "Brend kulrang").

Extension'larni qoldirib, menyularni chiqarmaslik uchun (masalan, ranglarni faqat o'z tugmalaringiz qo'yadi) `formatting: false` bering:

::: code-group

```tsx [React]
<Advanced editor={editor} formatting={false} />
```

```vue [Vue]
<Advanced :editor="editor" :formatting="false" />
```

:::

Menyular kit'ning boshqa menyulari kabi bezalgan. Namuna — `.writeon-swatch`, rangi `--writeon-swatch`'da, `style` atributi bilan emas, DOM orqali o'rnatiladi, shuning uchun `'unsafe-inline'`'siz Content Security Policy ostida ham ishlaydi. O'z menyuingiz uchun [O'z toolbar'ingiz](../recipes/custom-toolbar#o-z-rang-menyuingiz) sahifasiga qarang.

## Rasm o'lchami

Rasm tanlanganda toolbar'dagi Rasm tugmasi menyu ochadi: **Rasmni tahrirlash…**, rasm asl o'lchamining **Asl o'lcham**, **75%**, **50%** va **25%**'i, joriy o'lcham belgilangan holda. Burchak va yonlardagi tutqichlar tortib o'lchamni o'zgartiradi: nisbat saqlanadi, o'lcham ko'rinib turadi va shu o'lchamlarga yopishadi; bitta undo qadami qaytaradi. Tanlangan rasm tepasidagi toolbar ham shularni (va rasmni o'chirishni) taklif qiladi; klaviaturadan unga `Alt-F10` bilan o'tiladi. Tutqichlarni olib tashlash uchun `imageResize: false`, o'sha toolbar'ni olib tashlash uchun `imageToolbar: false` bering. Batafsil: [Rasm o'lchami](../recipes/image-size).

## Videolar {#videos}

Editorda `@writeon/advanced/video`'dan `video()` bo'lsa, toolbar'ga **Video** tugmasi, `/` menyusiga **Video** buyrug'i qo'shiladi. Ikkalasi ham YouTube yoki Vimeo havolasidan (yoki [o'zingizning provayderlaringizdan](../recipes/video#your-own-providers)) video qo'shadigan oynani ochadi, screen reader uchun sarlavha bilan. Tanlangan video tepasidagi toolbar uni tahrirlaydi yoki o'chiradi (klaviaturadan `Alt-F10`). Video UI faqat `video()` bor editorlar uchun yuklanadi; `video: false` uni olib tashlaydi. Batafsil, jonli misol bilan: [Videolar](../recipes/video#in-the-default-kit).

## Tema {#theme}

Har bir rang, burchak radiusi va shrift `.writeon-root`'dagi CSS o'zgaruvchisidir:

```css
.writeon-root {
  --writeon-color-accent: #0d9488;
  --writeon-color-accent-soft: #ccfbf1;
  --writeon-color-accent-text: #115e59;
  --writeon-radius: 4px;
  --writeon-font: "Inter", sans-serif;
}
```

Tungi rejim tizim sozlamasiga ergashadi. Aniq tanlash uchun `.writeon-root`'ga yoki uning istalgan ota elementiga `data-theme="dark"` yoki `data-theme="light"` qo'ying.

`.writeon-root`'dagi qoida rangni ikkala tema uchun ham belgilaydi. Asosiy rangingiz qorong'i fonda juda to'q bo'lsa, tungi temaga ham o'z qiymatlarini bering:

```css
.writeon-root[data-theme="dark"],
[data-theme="dark"] .writeon-root {
  --writeon-color-accent: #2dd4bf;
  --writeon-color-accent-soft: rgb(45 212 191 / 0.2);
  --writeon-color-accent-text: #99f6e4;
}
/* Tungi rejim tizimga ergashganda (hech qayerda data-theme yo'q). */
@media (prefers-color-scheme: dark) {
  .writeon-root:not([data-theme], [data-theme] *) {
    --writeon-color-accent: #2dd4bf;
    --writeon-color-accent-soft: rgb(45 212 191 / 0.2);
    --writeon-color-accent-text: #99f6e4;
  }
}
```

Qolgan o'zgaruvchilar (`--writeon-color-bg`, `-fg`, `-border`, `-muted` va boshqalar) `@writeon/kit/style.css`'ning boshida ro'yxat qilingan.

Kit'ning har bir qoidasi bitta klass specificity'siga ega. Shuning uchun Tailwind preflight kabi CSS reset'lar uni bekor qilmaydi, sizning bitta klassli istalgan qoidangiz esa uni ustidan yozadi.

## Telefonlarda

Sensorli ekranlarda muharrir fokusda bo'lganda toolbar ekran klaviaturasi ustiga yopishadi va yon tomonga aylantiriladi. Belgilangan matn ustidagi bubble u yerda o'chiq, chunki tizim o'z menyusini ko'rsatadi. Yopishishni `mobile: false` bilan o'chiring.

## Hajm

Toolbar va stillar uchun taxminan 3 KB JavaScript va 3.5 KB CSS (gzip); kengaytirilgan UI Floating UI bilan birga taxminan 11 KB bo'lib, kerak bo'lganda yuklanadi.
