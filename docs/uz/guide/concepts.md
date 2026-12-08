---
source: 95139347
---

# Asosiy tushunchalar

## Hujjat bu JSON

Muharrir kontenti `DocJSON` qiymatidir: **node**'lar va **mark**'lar daraxti.

- **Node** (tugun) hujjat tuzilishining bir bo'lagi: hujjatning o'zi, paragraf, sarlavha, ro'yxat, ro'yxat elementi, matn bo'lagi. Node'lar boshqa node'larni `content`'da saqlaydi.
- **Mark** (belgi) matn bo'lagidagi formatlash: qalin, kursiv, havola. U matnning `marks`'ida yoziladi.

```json
{
  "type": "doc",
  "schemaVersion": 1,
  "content": [
    {
      "type": "paragraph",
      "content": [
        {
          "type": "text",
          "text": "Hello",
          "marks": [
            {
              "type": "bold"
            }
          ]
        }
      ]
    }
  ]
}
```

Pastdagi muharrirda yozing, so'zni qalin qiling yoki ro'yxat boshlang va JSON qanday o'zgarishini kuzating:

<Demo name="document-json">

<<< @/snippets/l10n/uz/demo-document-json.ts

</Demo>

- **Shu JSON'ni saqlang.** U hech narsani yo'qotmaydi va brauzerga bog'liq emas. HTML va Markdown undan hosil qilinadi ([Saqlash va yuklash](./saving) sahifasiga qarang).
- `schemaVersion` formatning o'z versiyasi. U o'zgarganda `migrateDoc()` (yuklashda avtomatik ishlaydi) eski hujjatlarni yangi holatga keltiradi.

## Hujjatda nima bo'lishi mumkinligini extension'lar belgilaydi

Extension (kengaytma) schema'ga (sxemaga) node yoki mark turlarini qo'shadi, shuningdek xatti-harakat ham qo'shadi: tezkor tugmalar, input rule'lar (`## ` kabi Markdown uslubidagi qisqartmalar) va ProseMirror plaginlari. Preset'lar (tayyor to'plamlar) shunchaki extension'lar massividir:

```ts
import { basic } from '@writeon/core/presets'

basic() // everything
basic({ strike: false }) // without strikethrough
basic({ heading: { levels: [2, 3] } }) // only H2 and H3
basic({ link: { protocols: ['https'] } }) // https links only
```

Schema ruxsat bermagan kontent hujjat yuklanganda yoki joylashtirilganda (paste) tashlab yuboriladi. Serverda ham **xuddi shu extension'lardan** foydalaning ([Xavfsizlik](./security) sahifasiga qarang).

O'zingiznikini yozish uchun [O'z extension'ingiz](../recipes/custom-extension) sahifasini o'qing.

## Command'lar hujjatni o'zgartiradi

Command (buyruq) hujjatdagi bitta amal: belgilangan matnni qalin qilish, paragrafni sarlavhaga aylantirish, bekor qilish. Command'lar **fabrika** funksiyalardir: `toggleBold()` command qaytaradi, uni `editor.run()`'ga berasiz. Command qo'llanib bo'lmasa (masalan, bekor qiladigan narsa yo'qda Undo), `editor.run()` `false` qaytaradi. Command'lar `@writeon/core/commands`'da va yangi imkoniyat qo'shadigan paketlarda joylashgan.

<<< @/snippets/l10n/uz/commands.ts

## UI uchun holat

`editor.getSnapshot()` UI'ga odatda kerak bo'ladigan narsalarni o'z ichiga olgan o'zgarmas obyekt qaytaradi: faol mark'lar, joriy blok, belgilangan joy (selection), `canUndo`, `focused`, `editable`, `empty`. Bu o'zgarganda `editor.subscribe()` sizni chaqiradi (har bir microtask uchun bir marta, guruhlab).

React'da `useEditorState(editor, selector)` faqat tanlangan qiymat o'zgarganda qayta render qiladi; Vue'da u ref qaytaradi.

`editor.getText()` hujjatni oddiy matn sifatida qaytaradi, bloklar orasida bo'sh qator bilan. Masalan, so'zlarni sanash uchun:

```ts
const words = useEditorState(
  editor,
  () => editor.getText().split(/\s+/).filter(Boolean).length,
)
```

Command'lar va holat birga toolbar bo'ladi. Pastda har bir tugma command bajaradi; har o'zgarishdan keyin tugmalar holatni qayta o'qiydi: `aria-pressed` `isActive()`'dan, `disabled` `can()`'dan, muharrir tagidagi qator esa `getSnapshot()` va `getText()`'dan.

<Demo name="commands">

<<< @/snippets/l10n/uz/demo-commands.ts

</Demo>

[Headless UI](./headless-ui) buni siz uchun qiladi (tugmalar orasida klaviatura bilan yurishni ham), [standart kit](./kit) esa markup va stillarni ham qo'shadi.

## Hayot sikli

- `createEditor({ element })` darhol mount qiladi; `element` berilmasa, keyinroq `editor.mount(el)`'ni chaqiring. Hujjat va tarix `unmount()` va `mount()`'dan keyin ham saqlanib qoladi.
- `editor.destroy()` hamma narsani bo'shatadi. React va Vue adapterlari buni siz uchun bajaradi.
- `editor.pm` ProseMirror'ga to'g'ridan-to'g'ri kirish beradi. Bu **barqaror API emas**: istalgan minor relizda o'zgarishi mumkin.
