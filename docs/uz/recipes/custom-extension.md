---
source: 7e9da6f1
---

# O'z extension'ingiz

Extension (kengaytma) `defineExtension()` bilan yasalgan fabrika funksiyadir. Quyidagisi command, tezkor tugma va Markdown uslubidagi input rule bilan birga highlight (ajratib ko'rsatish) mark'ini qo'shadi:

<<< @/snippets/l10n/uz/custom-extension.ts

Extension qismlari:

| Maydon            | Nima qiladi                                                              |
| ----------------- | ------------------------------------------------------------------------ |
| `name`            | Yagona bo'lishi kerak; bir xil nomli ikkita extension xato hisoblanadi   |
| `nodes`, `marks`  | Schema'ga qo'shiladigan ProseMirror node va mark spec'lari               |
| `attributes`      | Boshqa extension'larning node'lariga qo'shiladigan atributlar (pastda)   |
| `keymap(ctx)`     | Command'larga tezkor tugmalar (`Mod` Apple'da Cmd, boshqa joyda Ctrl) |
| `inputRules(ctx)` | Yozilganda o'zgarish chaqiradigan andozalar                              |
| `plugins(ctx)`    | Istalgan ProseMirror plaginlari                                          |
| `requires`        | Birga bo'lishi shart bo'lgan extension'lar nomlari                       |
| `priority`        | Keymap va plaginlarda kattasi birinchi ishlaydi (sukut bo'yicha 100)     |

Esda tuting:

- **Uni serverga ham qo'shing**, aks holda `validate()` yangi mark'ni noma'lum deb olib tashlaydi.
- Command'lar xuddi ichki o'rnatilganlari kabi command qaytaradigan fabrikalardir, shuning uchun `editor.run(toggleHighlight())` va `editor.can(toggleHighlight())` bir xil o'qiladi.
- Node yoki mark'i bor extension `createEditor()`'ga berilishi shart. `editor.extend()` faqat xatti-harakat qo'shadi; buning uchun extension'ni `@writeon/advanced` qilganidek schema qismi va xatti-harakat qismiga ajrating.

## Mavjud node'ga atribut

`attributes` boshqa extension yaratgan node'larga, o'sha extension'ni o'zgartirmasdan, atribut qo'shadi. `textAlign()` shunday yasalgan. Quyidagisi eski editor rasmlarga yozgan id'ni saqlab qoladi:

<<< @/snippets/l10n/uz/node-attribute.ts

- `validate` hujjatda qaysi qiymatlar bo'lishi mumkinligini belgilaydi; serverdagi `validate()` boshqa har qanday qiymatni `default`'ga qaytaradi.
- `parse` qiymatni HTML'dan o'qiydi (`undefined` sukut bo'yicha qiymatni bildiradi); `render` uni qayta yozadi yoki hech narsa yozmaslik uchun `null` qaytaradi.
- Ikki extension bir node'ga bir xil atributni qo'sha olmaydi.
