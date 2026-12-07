---
source: 04fc122f
---

# Boshlash

::: tip 0.x'dan o'tyapsizmi?
[1.0 ga o'tish](./upgrade-1) sahifasiga qarang. Versiya nimani o'zgartira olishi [Barqarorlik](./stability) sahifasida.
:::

## Qaysi paketlar kerak {#which-packages-you-need}

`@writeon/core`'dan boshlang; qolganlarini ular beradigan narsa kerak bo'lganda qo'shasiz.

| Paket               | Nima beradi                                                        | Qachon                                  |
| ------------------- | ------------------------------------------------------------------ | --------------------------------------- |
| `@writeon/core`     | Muharrirning o'zi: matn, sarlavhalar, ro'yxatlar, havolalar, undo  | Doim                                    |
| `@writeon/react`, `@writeon/vue` | Komponentlaringiz uchun `useEditor()` va `<EditorContent>` | React yoki Vue ilovada              |
| `@writeon/kit`      | Tayyor toolbar, menyular va stillar                                | UI'ni o'zingiz yasamoqchi bo'lmasangiz ([Standart kit](./kit)) |
| `@writeon/advanced` | Vazifalar ro'yxati, kod bloklari, rasmlar, jadvallar, eslatmalar, videolar | Kerak bo'lganda ([Basic va advanced](./basic-and-advanced)) |
| `@writeon/html`, `@writeon/markdown` | Hujjatni HTML yoki Markdown'ga va qaytarib o'girish | Kontentni ko'rsatish yoki import qilish uchun ([Saqlash va yuklash](./saving)) |
| `@writeon/server`   | Brauzerdan kelgan hujjatlarni tekshirish va tozalash                | Serveringizda ([Xavfsizlik](./security)) |

Build bosqichi yo'qmi (Blade, Twig, oddiy HTML)? Buning o'rniga CDN'dan [web komponent](./element)'ni ishlating.

## O'rnatish

::: code-group

```sh [npm]
npm install @writeon/core
# va kerak bo'lsa, framework'ingiz uchun adapter
npm install @writeon/react   # React 18+
npm install @writeon/vue     # Vue 3.3+
```

```sh [pnpm]
pnpm add @writeon/core
# va kerak bo'lsa, framework'ingiz uchun adapter
pnpm add @writeon/react   # React 18+
pnpm add @writeon/vue     # Vue 3.3+
```

```sh [yarn]
# Yarn peer dependency'larni o'zi o'rnatmaydi: ularni sanab bering
yarn add @writeon/core prosemirror-commands prosemirror-history prosemirror-inputrules \
  prosemirror-keymap prosemirror-model prosemirror-schema-list \
  prosemirror-state prosemirror-transform prosemirror-view
# va kerak bo'lsa, framework'ingiz uchun adapter
yarn add @writeon/react   # React 18+
yarn add @writeon/vue     # Vue 3.3+
```

```sh [bun]
bun add @writeon/core
# va kerak bo'lsa, framework'ingiz uchun adapter
bun add @writeon/react   # React 18+
bun add @writeon/vue     # Vue 3.3+
```

:::

ProseMirror paketlari peer dependency sifatida o'rnatiladi, shuning uchun ilovangizda har biridan bittadan nusxa bo'ladi. npm (7+), pnpm va bun ularni o'zi o'rnatadi; Yarn'da yuqoridagidek o'zingiz qo'shasiz.

## Birinchi muharriringiz

Muharrir **extension**'lardan (kengaytmalardan) tuziladi. `basic()` paragraflar, sarlavhalar, qalin, kursiv, tagi chizilgan, ustidan chizilgan matn, inline kod, havolalar, ro'yxatlar, iqtiboslar, qator ko'chirish va undo/redo'ni beradi.

Har bir muharrirga **label** (yorliq) kerak: bu ekran o'quvchi dasturlar tahrirlanadigan maydon uchun o'qib beradigan nom.

::: code-group

<<< @/snippets/l10n/uz/quickstart-vanilla.ts [Vanilla]

<<< @/snippets/l10n/uz/quickstart-react.tsx [React]

<<< @/snippets/l10n/uz/QuickstartVue.vue [Vue]

:::

Yuqoridagi `onChange` hujjatni JSON ko'rinishida konsolga chiqaradi: saqlanadigan narsa shu (qarang: [Saqlash va yuklash](./saving)).

### Sinab ko'ring {#try-it}

Mana shu muharrir ishlab turibdi. Yadroda **toolbar yo'q**: u tahrirlashni beradi, tugmalar esa sizniki (bu yerda bitta **Bold** tugmasi) yoki [standart kit](./kit)'niki. Sinab ko'ring:

- qator boshida `## ` sarlavha, `- ` ro'yxat, `1. ` raqamli ro'yxat, `> ` iqtibos qiladi;
- yozayotganda `**qalin**` yoki `*kursiv*`;
- matnni belgilab **Bold**'ni bosing yoki `Ctrl+B` (Mac'da `⌘B`);
- `Ctrl+Z` (`⌘Z`) bekor qiladi, `Ctrl+Shift+Z` (`⌘⇧Z`) qaytaradi.

<Demo name="first-editor">

<<< @/snippets/l10n/uz/demo-first-editor.ts

</Demo>

Misol matn stillarini kit'ning CSS'idan oladi; hech qanday CSS'siz muharrir ishlaydi, lekin oddiy matnga o'xshab ko'rinadi (qarang: [Stillar](#stillar)).

## Stillar

Yadro hech qanday still bilan kelmaydi. Bo'shliqlar va qator ko'chishlari to'g'ri ko'rinishi uchun ProseMirror'ga faqat shu bitta qoida kerak:

```css
.ProseMirror {
  white-space: pre-wrap;
  word-wrap: break-word;
}
```

`placeholder` ham faqat CSS bilan ko'rinadi. Bo'sh birinchi paragrafga uning matni bilan `data-placeholder` qo'yiladi:

```css
.ProseMirror > [data-empty]::before {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  color: #6b7280;
  pointer-events: none;
}
```

Sarlavhalar, ro'yxatlar va iqtiboslar `.ProseMirror` ichidagi `h2`, `ul`, `blockquote` va boshqalar uchun saytingiz stillarini oladi. Yoki [standart kit](./kit)'ning CSS'idan foydalaning: temasini o'zgartirsa bo'ladigan toolbar va kontent stillari bitta faylda; kontent stillari toolbar'siz ham ishlaydi, yuqoridagi misoldagidek (`import '@writeon/kit/style.css'` va `writeon-root`, `writeon-content` klasslari).

## Keyingi qadamlar

- [Boshqa framework'lar](./frameworks): Svelte, Angular, Solid, Lit va boshqalar.
- [Web komponent](./element): Blade, Twig va oddiy HTML formalari uchun `<writeon-editor>`, build'siz.
- [Asosiy tushunchalar](./concepts): hujjatlar, extension'lar, command'lar va holat.
- [Saqlash va yuklash](./saving): JSON'ni saqlang, HTML yoki Markdown'ga o'giring.
- [Xavfsizlik](./security): saqlash yoki ko'rsatishdan oldin serverda tekshiring.
