---
source: 5ff4452c
---

# O'z toolbar'ingiz

Kit (tayyor to'plam) majburiy emas. `@mfsv-rte/ui` bilan klaviatura qo'llab-quvvatlashi va ARIA saqlanib qoladi, markup'ni esa o'zingiz yozasiz, masalan Tailwind bilan:

<<< @/snippets/l10n/uz/headless-react.tsx

`getItemProps()`'dan nimalar olasiz: `type="button"`, `aria-label`, yoqib-o'chiriladigan tugmalar uchun `aria-pressed`, `aria-keyshortcuts`, command bu yerda ishlay olmasa `disabled`, harakatlanuvchi (roving) `tabindex` va tugma bosilganda muharrirdagi belgilangan joyni saqlab qoladigan ishlovchilar.

Command tugmasi bo'lmagan narsani (havola tugmasi, menyu ochuvchi) strelkalar bilan navigatsiyaga qo'shish uchun `getCustomItemProps(id, props)`'dan foydalaning.

Oddiy JavaScript uchun [Headless UI](../guide/headless-ui#plain-javascript) sahifasiga qarang.
