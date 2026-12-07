---
source: 22e3fc77
---

# Qulaylik (accessibility)

WCAG 2.2 AA loyiha maqsadi. Amalda bu quyidagini anglatadi:

## Tahrirlanadigan maydon

- `label` majburiy: tahrirlanadigan maydon `aria-multiline` va siz bergan nomga ega `role="textbox"` bo'ladi (`'Article text'` yoki `{ labelledBy: 'heading-id' }`).
- Placeholder faqat ko'rsatilmaydi, balki ovoz bilan ham o'qib beriladi.
- Tab tuzoqqa tushirilmaydi: u ro'yxat elementlarini ichkariga suradi va jadval kataklari orasida yuradi, boshqa hamma joyda esa muharrirdan chiqib ketadi.

## UI controller'lari

`@writeon/ui`'dagi hamma narsa va uning ustiga qurilgan kit (tayyor to'plam) WAI-ARIA Authoring Practices'ga amal qiladi:

| Controller             | Andoza                             | Klaviatura                                                    |
| ---------------------- | ---------------------------------- | ------------------------------------------------------------- |
| `createToolbar`        | Toolbar                            | Bitta Tab to'xtash joyi, strelkalar, Home/End                  |
| `createMenu`           | Menyu tugmasi                      | Strelkalar, Enter/Space, Escape, yozib o'tish                  |
| `createLinkPopover`    | Dialogga o'xshash forma            | `Mod-k`, Escape                                               |
| `createImageDialog`    | Modal dialog                       | Fokus ichkariga o'tadi va ichida ushlab turiladi, Escape      |
| `createVideoDialog`    | Modal dialog                       | Fokus ichkariga o'tadi va ichida ushlab turiladi, Escape      |
| `createBubbleMenu`     | Belgilangan matn yonidagi toolbar  | Kirish uchun `Alt-F10`, qaytish uchun Escape                  |
| `createSuggestionMenu` | Listbox'li combobox                | Fokus muharrirda qoladi; strelkalar, Enter/Tab, Escape        |
| `createTooltip`        | Tooltip (WCAG 1.4.13)              | Fokusda chiqadi, Escape yopadi, ustiga sichqoncha olib borsa bo'ladi |

Yoqib-o'chiriladigan tugmalar `aria-pressed`'dan foydalanadi, tezkor tugmalar `aria-keyshortcuts` orqali e'lon qilinadi, taklif ro'yxati esa nechta variant borligini polite live region'da e'lon qiladi.

## Rasmlar

Rasm bezak sifatida belgilanmagan bo'lsa (`alt=""`), alt matn majburiy. Tavsifi yo'q rasmlarda `data-alt-missing` bo'ladi, shunda ularni ko'rsatib qo'yishingiz mumkin.

## Tarjimalar

UI matnlari sukut bo'yicha inglizcha. `@writeon/ui/locales/uz` va `@writeon/ui/locales/ru` birga keladi; ularni `messages` sifatida bering yoki alohida matnlarni almashtiring:

```ts
import uz from '@writeon/ui/locales/uz'

createToolbar(editor, { items, messages: uz })
createToolbar(editor, { items, messages: { bold: 'Strong' } })
```

Writeon'da yo'q til uchun inglizchadan boshlang, shunda minor relizda qo'shilgan matn tur tekshiruvini buzmaydi, balki inglizcha ko'rinadi:

```ts
import { en, type Messages } from '@writeon/ui'

export const kk: Messages = {
  ...en,
  bold: 'Қалың',
  italic: 'Курсив',
  // …tarjima qiladigan qolgan matnlar
}
```
