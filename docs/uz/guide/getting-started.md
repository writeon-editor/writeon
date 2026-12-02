---
source: 4c5296e6
---

# Boshlash

::: warning Reliz nomzodi
Bu sahifalar 1.0'ni tasvirlaydi, u hozir reliz nomzodi (release candidate). Uni `rc` tegi bilan o'rnating (`npm install @writeon/core@rc`); tegsiz 0.x o'rnatiladi. 0.x'dan o'tayotgan bo'lsangiz: [1.0 ga o'tish](./upgrade-1).
:::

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

## Stillar

Yadro hech qanday still bilan kelmaydi. Bo'shliqlar va qator ko'chishlari to'g'ri ko'rinishi uchun ProseMirror'ga faqat shu bitta qoida kerak:

```css
.ProseMirror {
  white-space: pre-wrap;
  word-wrap: break-word;
}
```

Yoki [standart kit](./kit)'dan foydalaning: temasini o'zgartirsa bo'ladigan toolbar va kontent stillari bitta CSS faylda.

## Keyingi qadamlar

- [Boshqa framework'lar](./frameworks): Svelte, Angular, Solid, Lit va boshqalar.
- [Web komponent](./element): Blade, Twig va oddiy HTML formalari uchun `<writeon-editor>`, build'siz.
- [Asosiy tushunchalar](./concepts): hujjatlar, extension'lar, command'lar va holat.
- [Saqlash va yuklash](./saving): JSON'ni saqlang, HTML yoki Markdown'ga o'giring.
- [Xavfsizlik](./security): saqlash yoki ko'rsatishdan oldin serverda tekshiring.
