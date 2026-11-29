---
source: bd6d38a6
---

# Boshlash

::: warning Dastlabki ishlab chiqish bosqichi
mfsv-rte hali npm'ga chiqarilmagan. 1.0 versiyagacha API o'zgarishi mumkin.
:::

## O'rnatish

```sh
npm install @mfsv-rte/core
# and the adapter for your framework, if you use one
npm install @mfsv-rte/react   # React 18+
npm install @mfsv-rte/vue     # Vue 3.3+
```

ProseMirror paketlari peer dependency sifatida o'rnatiladi, shuning uchun ilovangizda har biridan bittadan nusxa bo'ladi.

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
