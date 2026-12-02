---
source: 24c5154f
---

# 1.0 ga o'tish

1.0 — [barqarorlik va'dasi](./stability) qamrab oladigan birinchi reliz. 0.x'dan o'tishda kodingiz va CSS'ingizdagi ba'zi nomlarni o'zgartirasiz. **Saqlangan hujjatlar uchun hech narsa qilish shart emas:** 1.0 0.x saqlagan har bir hujjatni va har bir HTML qiymatni o'qiydi.

## `rte-` prefiksi endi `writeon-`

Loyiha Writeon deb nomlanishidan oldin uning CSS'i `rte-` prefiksini ishlatardi. Endi har bir klass, CSS o'zgaruvchisi, data atributi va yaratiladigan id `writeon-` ishlatadi:

| 0.x | 1.0 |
| --- | --- |
| `.rte-root`, `.rte-content`, `.rte-toolbar`, … | `.writeon-root`, `.writeon-content`, `.writeon-toolbar`, … |
| `--rte-color-accent`, `--rte-radius`, … | `--writeon-color-accent`, `--writeon-radius`, … |
| `data-rte-item`, `data-rte-upload` | `data-writeon-item`, `data-writeon-upload` |
| `--rte-upload-progress` | `--writeon-upload-progress` |
| `toHTML()` chiqishidagi `class="rte-embed"` | `class="writeon-embed"` |

Loyihangizda nimani o'zgartirish kerakligini toping:

```sh
grep -rnE -- "rte-" src/
```

Ko'p loyihalarda stillar va shablonlardagi `rte-`'ni `writeon-`'ga almashtirishning o'zi yetarli. Maxsus bloklar uchun klass o'rniga `[data-embed]`'ni tanlang: bu atribut o'zgarmagan va har bir versiyaning HTML'ida bor.

## Nomi o'zgargan API'lar

| 0.x | 1.0 |
| --- | --- |
| `editor.enable(…)` | `editor.extend(…)` |
| `@writeon/ui`'dagi `format()` | `formatMessage()` |
| `textAlignmentAt(editor.pm.state)` | `activeTextAlign(editor)` |
| `activeFontFamily(editor.pm.state)`, `activeTextColor(…)`, `embedKinds(…)`, `selectedEmbed(…)` | o'sha funksiyalar `editor` bilan |
| React `useToolbar()`'dagi `toolbar.state.active` | `toolbar.active` (`enabled`, `focusId` ham) |

Yangilanishdan keyin TypeScript ularning har birini ko'rsatadi. `enable()` va `format()` 0.3'dan beri konsolda ogohlantirgan.

## Tekshirib ko'rish kerak bo'lgan xatti-harakatlar

- `validate()`, `toHTML()` va `toSafeHTML()` ruxsat etilgan havola protokollarini extension'laringizdagi `link()`'dan oladi. `urls.protocols`'ni faqat ularni takrorlash uchun bergan bo'lsangiz, olib tashlashingiz mumkin.
- `setHeading()`, `toggleHeading()` va `heading({ levels })` tiplarda `1` dan `6` gacha qabul qiladi.
- `@writeon/advanced/embed` [tajribaviy](./stability#nimani-qamramaydi): API'si minor relizda o'zgarishi mumkin; saqlangan bloklar yuklanaveradi.

## Saqlangan hujjatlar

Hech narsa qilish shart emas. JSON hujjatlar `schemaVersion: 1` bo'lib qoladi, `<writeon-editor>` bor forma saqlagan HTML esa o'sha hujjatga qaytib o'qiladi (eski `rte-embed` klasslari bilan ham). Buni test chop etilgan 0.x relizlari yaratgan hujjatlarda tekshiradi.
