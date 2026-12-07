---
source: 726c2218
---

# O'z toolbar'ingiz

Kit (tayyor to'plam) majburiy emas. `@writeon/ui` bilan klaviatura qo'llab-quvvatlashi va ARIA saqlanib qoladi, markup'ni esa o'zingiz yozasiz, masalan Tailwind bilan:

::: code-group

<<< @/snippets/l10n/uz/headless-react.tsx [React]

<<< @/snippets/l10n/uz/HeadlessToolbar.vue [Vue]

:::

`getItemProps()`'dan nimalar olasiz: `type="button"`, `aria-label`, yoqib-o'chiriladigan tugmalar uchun `aria-pressed`, `aria-keyshortcuts`, command bu yerda ishlay olmasa `disabled`, harakatlanuvchi (roving) `tabindex` va tugma bosilganda muharrirdagi belgilangan joyni saqlab qoladigan ishlovchilar.

Command tugmasi bo'lmagan narsani (havola tugmasi, menyu ochuvchi) strelkalar bilan navigatsiyaga qo'shish uchun `getCustomItemProps(id, props)`'dan foydalaning.

Oddiy JavaScript uchun [Headless UI](../guide/headless-ui#plain-javascript) sahifasiga qarang.

## O'z rang menyuingiz

`useMenu()` kit'dagidek klaviatura va ARIA'ga ega menyu tugmasini beradi. Uning tanlovlarini `textColors(editor)`'dan yasang, shunda menyu aynan editor qabul qiladigan ranglarni taklif qiladi:

::: code-group

<<< @/snippets/l10n/uz/color-menu-react.tsx [React]

<<< @/snippets/l10n/uz/ColorMenu.vue [Vue]

:::

- `isActive` har bir bandni tanlovga (`menuitemradio`) aylantiradi, birinchi faoli belgilanadi.
- `useEditorState()` belgilangan joydagi rang o'zgarganda tugmani qayta render qiladi.
- Xuddi shunday shriftlar (`fontFamilies`, `setFontFamily`, `activeFontFamily`) va tekislash (`setTextAlign`, `activeTextAlign`) uchun ham ishlaydi.
