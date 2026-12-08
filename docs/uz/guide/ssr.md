---
source: 0d4a3468
---

# Serverda render qilish

Server tomonda render qilishda (SSR) server sahifani tayyor HTML qilib yuboradi, shuning uchun o'quvchi kontentni hech qanday JavaScript ishlamasdan oldin ko'radi. Keyin brauzerda JavaScript yuklanadi va sahifani interaktiv qiladi; bu qadam *hydration* deyiladi.

Yadro va adapterlar serverda DOM'ga tegmasdan ishlaydi. Muharrirning o'zi faqat brauzerda mount bo'la oladi, shuning uchun serverda `<EditorContent>` bo'sh element chiqaradi, agar unga ko'rsatiladigan HTML'ni bermasangiz.

Xuddi shu hujjatdan `toHTML()` bilan yasalgan `html`'ni bering. Sahifa kontentni darhol ko'rsatadi, muharrir esa mount bo'lganda shu elementni o'z qo'liga oladi. Faqat birinchi qiymat ishlatiladi.

::: code-group

<<< @/snippets/l10n/uz/ssr-next.tsx [Next.js]

<<< @/snippets/l10n/uz/SsrNuxt.vue [Nuxt]

:::

Bilish kerak bo'lgan narsalar:

- `extensions`'ni bir marta (komponentdan tashqarida) yarating va o'sha massivning o'zini ulashing.
- `useEditor()` `content` va `label`'ni bir marta, yaratilish paytida o'qiydi. Keyinroq hujjatni almashtirish uchun `editor.setContent()`'dan foydalaning.
- Standart kit'ning `<Toolbar>`'i mount bo'lishidan oldin o'z balandligini band qilib qo'yadi, shuning uchun sahifa sakramaydi.
