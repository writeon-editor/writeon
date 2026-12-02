---
source: a17b9d58
---

# Mavjud HTML'ni ko'chirish

Boshqa editor saqlagan (yoki qo'lda yozilgan) kontent o'sha editorning odatlari bilan yozilgan HTML: uning klasslari, atributlari, Writeon'da node'i yo'q bloklar. `fromHTML()` extension'laringiz tasvirlaganini saqlaydi, qolganini indamay tashlab yuboradi. Shuning uchun avval tekshirib ko'ring.

## 1. Nima yo'qolishini ko'ring

`inspectHTML()` `fromHTML()` kabi o'qiydi va hujjat saqlamaydigan narsalarni ro'yxat qiladi. Uni serverda, editor ishlatadigan extension'lar bilan, saqlangan har bir qiymat ustidan ishga tushiring:

<<< @/snippets/l10n/uz/inspect-html.ts

Har bir bandning `kind`'i bor:

| `kind` | Ma'nosi | Misol |
| --- | --- | --- |
| `element` | Bu tegni hech bir extension o'qimaydi. `textKept: true` bo'lsa, teg olib tashlanadi, matni qoladi; `false` bo'lsa, ichidagisi bilan birga yo'qoladi. | `span` (saqlanadi), `iframe`, `script` |
| `attribute` | O'qilgan elementning qayta yozilmaydigan atributi. | `class`, `target`, `data-id` |
| `style` | Qayta yozilmaydigan `style` deklaratsiyasi. | `textAlign()`'siz `text-align: justify`, `white-space: pre-wrap` |

Ro'yxatda hammasi bor, odatda yo'qotsa bo'ladiganlari ham (`class`, matn atrofidagi `span`). Har bir band bo'yicha o'zingiz qaror qiling; hech narsa yashirilmaydi.

## 2. Keraklisini saqlab qoling

- **Buni formatlash extension'i allaqachon qiladi:** tekislash, shriftlar va ranglar [`@writeon/advanced/formatting`](../guide/basic-and-advanced#shrift-rang-va-tekislash)'da. Uni qo'shib, ro'yxatni qayta ishga tushiring.
- **Writeon'da bor node'dagi atribut**, masalan backend rasmlardan o'qiydigan id: `attributes` bilan extension, [O'z extension'ingiz](./custom-extension#mavjud-node-ga-atribut) sahifasiga qarang.
- **Writeon'da node'i yo'q blok**, masalan video: [maxsus blok](./custom-blocks) yoki extension'dagi o'z node'ingiz.
- **Ko'rinish uchun klasslar** (`text-2xl`, `list-disc`): render qilingan kontentni o'rniga CSS bilan bezang (`.article h2 { … }`). Writeon oddiy, semantik HTML yozadi.

Xuddi shu extension'larni serverga ham qo'shing, aks holda ular saqlagan narsani `validate()` olib tashlaydi.

## 3. JSON saqlang

Ro'yxatda faqat yo'qotishga rozi bo'lgan narsangiz qolganda, har bir qiymatni bir marta o'giring va JSON hujjatni (`schemaVersion` bilan) saqlang. Shundan keyin editor uni o'z holicha yuklaydi: parse yo'q, yo'lda hech narsa yo'qolmaydi; HTML kerak bo'lganda undan `toHTML()` yoki `toSafeHTML()` bilan yasaladi.

HTML saqlashda davom etsangiz, uni DOM bor joyda `fromHTML()` bilan o'qing. Next.js va serverda render qilinadigan boshqa ilovalarda server render'ida DOM yo'q: brauzerda parse qiling (editorni `next/dynamic` va `ssr: false` bilan yuklang) yoki linkedom ya jsdom'dan `document` bering.
