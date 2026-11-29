---
source: 4f2c9ed3
---

# Boshlash

::: warning Dastlabki ishlab chiqish bosqichi
mfsv-rte hali npm'ga chiqarilmagan. 1.0 versiyagacha API o'zgarishi mumkin.
:::

## O'rnatish

::: code-group

```sh [npm]
npm install @mfsv-rte/core
# va kerak bo'lsa, framework'ingiz uchun adapter
npm install @mfsv-rte/react   # React 18+
npm install @mfsv-rte/vue     # Vue 3.3+
```

```sh [pnpm]
pnpm add @mfsv-rte/core
# va kerak bo'lsa, framework'ingiz uchun adapter
pnpm add @mfsv-rte/react   # React 18+
pnpm add @mfsv-rte/vue     # Vue 3.3+
```

```sh [yarn]
# Yarn peer dependency'larni o'zi o'rnatmaydi: ularni sanab bering
yarn add @mfsv-rte/core prosemirror-commands prosemirror-history prosemirror-inputrules \
  prosemirror-keymap prosemirror-model prosemirror-schema-list \
  prosemirror-state prosemirror-transform prosemirror-view
# va kerak bo'lsa, framework'ingiz uchun adapter
yarn add @mfsv-rte/react   # React 18+
yarn add @mfsv-rte/vue     # Vue 3.3+
```

```sh [bun]
bun add @mfsv-rte/core
# va kerak bo'lsa, framework'ingiz uchun adapter
bun add @mfsv-rte/react   # React 18+
bun add @mfsv-rte/vue     # Vue 3.3+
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

- [Asosiy tushunchalar](./concepts): hujjatlar, extension'lar, command'lar va holat.
- [Saqlash va yuklash](./saving): JSON'ni saqlang, HTML yoki Markdown'ga o'giring.
- [Xavfsizlik](./security): saqlash yoki ko'rsatishdan oldin serverda tekshiring.
