---
source: 8819a555
---

# Standart kit

`@writeon/kit` headless controller'lar ustiga qurilgan tayyor UI (kit — tayyor to'plam): bitta CSS fayl, toolbar (asboblar paneli) va kengaytirilgan UI.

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
  - rasm dialogi, `upload` berilsa esa qurilmadan, sudrab tashlash (drop) va joylashtirish (paste) orqali yuklash;
  - `/` buyruqlar menyusi (`slash`), `@` mention'lar (`mentions`) va belgilangan matn ustidagi bubble menyu (`bubble`).

Uning kodi alohida chunk bo'lib, mount qilingandan keyin yuklanadi.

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

Kit'ning har bir qoidasi bitta klass specificity'siga ega. Shuning uchun Tailwind preflight kabi CSS reset'lar uni bekor qilmaydi, sizning bitta klassli istalgan qoidangiz esa uni ustidan yozadi.

## Telefonlarda

Sensorli ekranlarda muharrir fokusda bo'lganda toolbar ekran klaviaturasi ustiga yopishadi va yon tomonga aylantiriladi. Belgilangan matn ustidagi bubble u yerda o'chiq, chunki tizim o'z menyusini ko'rsatadi. Yopishishni `mobile: false` bilan o'chiring.

## Hajm

Toolbar va stillar uchun taxminan 3 KB JavaScript va 3.5 KB CSS (gzip); kengaytirilgan UI Floating UI bilan birga taxminan 11 KB bo'lib, kerak bo'lganda yuklanadi.
