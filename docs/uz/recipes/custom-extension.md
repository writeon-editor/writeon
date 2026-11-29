---
source: 72f00448
---

# O'z extension'ingiz

Extension (kengaytma) `defineExtension()` bilan yasalgan fabrika funksiyadir. Quyidagisi command, tezkor tugma va Markdown uslubidagi input rule bilan birga highlight (ajratib ko'rsatish) mark'ini qo'shadi:

<<< @/snippets/l10n/uz/custom-extension.ts

Extension qismlari:

| Maydon            | Nima qiladi                                                              |
| ----------------- | ------------------------------------------------------------------------ |
| `name`            | Yagona bo'lishi kerak; bir xil nomli ikkita extension xato hisoblanadi   |
| `nodes`, `marks`  | Schema'ga qo'shiladigan ProseMirror node va mark spec'lari               |
| `keymap(ctx)`     | Command'larga tezkor tugmalar (`Mod` Apple'da Cmd, boshqa joyda Ctrl) |
| `inputRules(ctx)` | Yozilganda o'zgarish chaqiradigan andozalar                              |
| `plugins(ctx)`    | Istalgan ProseMirror plaginlari                                          |
| `requires`        | Birga bo'lishi shart bo'lgan extension'lar nomlari                       |
| `priority`        | Keymap va plaginlarda kattasi birinchi ishlaydi (sukut bo'yicha 100)     |

Esda tuting:

- **Uni serverga ham qo'shing**, aks holda `validate()` yangi mark'ni noma'lum deb olib tashlaydi.
- Command'lar xuddi ichki o'rnatilganlari kabi command qaytaradigan fabrikalardir, shuning uchun `editor.run(toggleHighlight())` va `editor.can(toggleHighlight())` bir xil o'qiladi.
- Node yoki mark'i bor extension `createEditor()`'ga berilishi shart. `editor.enable()` faqat xatti-harakat qo'shadi; buning uchun extension'ni `@mfsv-rte/advanced` qilganidek schema qismi va xatti-harakat qismiga ajrating.
