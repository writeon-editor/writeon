---
source: 1b135f22
---

# Web komponent

`@writeon/element` — muharrirning HTML element ko'rinishi, `<writeon-editor>`. Unga framework ham, build qadami ham kerak emas, shuning uchun serverda render qilinadigan sahifalarga mos: Laravel Blade, Symfony Twig, Django, Rails, oddiy HTML. `<form>` ichida `<textarea>` kabi ishlaydi.

## O'rnatish

CDN'dan, build'siz. Sinab ko'rgan versiyangizni qotirib qo'ying:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@writeon/element@1/dist/style.css" />
<script type="module" src="https://cdn.jsdelivr.net/npm/@writeon/element@1/dist/cdn/writeon-editor.js"></script>
```

CDN fayli ichida hamma narsa bor (gzip'da taxminan 115 KB). Bundler (Vite, webpack) bilan esa paketni o'rnating; u ProseMirror va Writeon'ni ilovangizning qolgan qismi bilan bo'lishadi:

```sh
npm install @writeon/element
```

```ts
import '@writeon/element/style.css'
import '@writeon/element' // <writeon-editor>'ni ro'yxatdan o'tkazadi
```

## Formada ishlatish

Ichiga nomi va joriy qiymati bilan `<textarea>` qo'ying:

::: code-group

```blade [Blade]
<form method="post" action="/posts/{{ $post->id }}">
  @csrf
  <writeon-editor label="Maqola matni" locale="uz">
    <textarea name="body" required>{{ $post->body }}</textarea>
  </writeon-editor>
  <button>Saqlash</button>
</form>
```

```twig [Twig]
<form method="post">
  <writeon-editor label="Maqola matni" locale="uz">
    <textarea name="body" required>{{ post.body }}</textarea>
  </writeon-editor>
  <button>Saqlash</button>
</form>
```

```html [HTML]
<form method="post">
  <writeon-editor label="Maqola matni" locale="uz">
    <textarea name="body">&lt;p&gt;Salom&lt;/p&gt;</textarea>
  </writeon-editor>
  <button>Saqlash</button>
</form>
```

:::

Qiymatni **escape qilib** chiqaring (`{{ }}`, `{!! !!}` yoki `|raw` emas). Textarea matnni ko'rsatadi, hech qachon ishga tushirmaydi, shuning uchun saqlangan HTML sahifa yuklanayotganda ishlab ketolmaydi.

### Sinab ko'ring {#try-it}

Bu yerda forma ma'lumotni yubormaydi, nima yuborishini ko'rsatadi. Saqlangan qiymatda `<b>` bor, muharrir esa uni `<strong>` qilib yozadi:

- Hech narsani o'zgartirmasdan **Save**'ni bosing: forma asl qiymatni o'zgarishsiz, `<b>` bilan yuboradi.
- Biror narsa yozib, **Save**'ni yana bosing: endi muharrirning HTML'i, `<strong>` bilan yuboriladi.
- Butun matnni o'chirib, **Save**'ni bosing: `required` formani to'xtatadi va sababini aytadi.
- **Reset** asl qiymatni qaytaradi.

<Demo name="element-form">

<<< @/snippets/l10n/uz/demo-element-form.ts

</Demo>

`value` atributi yo'q (element uni topsa, konsolda ogohlantiradi): JavaScript ishga tushguncha va umuman ishlamasa ham maydonni textarea ushlab turadi. JavaScript'dan `value` xossasini o'rnating.

Element textarea bilan nima qiladi:

- **Element ishga tushguncha, JavaScript yuklanmasa esa umuman, maydon — textarea.** Forma matnni baribir yuboradi. Element ishga tusha olmasa (accessible nom yo'q, qiymatni o'qib bo'lmaydi), textarea qoladi va `writeon-error` hodisasi sababini aytadi.
- Ishga tushgach, textarea'ning `name`, `required`, `disabled` va `id`'sini (`<label for>` uchun) oladi va uni yashiradi.
- **Foydalanuvchi matnni o'zgartirmaguncha forma asl qiymatni o'zgarishsiz yuboradi**, hatto muharrir saqlamaydigan HTML'ni ham. Sahifani ochib saqlash eski kontentni hech qachon qayta yozmaydi.
- O'zgarishdan keyin forma muharrirning HTML'ini yuboradi.

Boshqa jihatlarda ham forma maydonidek ishlaydi: `required` yuborishni to'xtatadi va muharrirga fokus beradi (xabar muharrir tilida), forma `reset` asl qiymatni qaytaradi, `disabled` `<fieldset>` esa uni faqat o'qishga o'tkazadi va formadan chiqaradi.

## Atributlar

| Atribut | Ma'nosi |
| --- | --- |
| `label` | Accessible nom. Majburiy, agar `<label for="…">` textarea'ning `id`'siga ishora qilmasa. |
| `name` | Forma maydoni nomi. Odatda textarea'dan olinadi. |
| `locale` | `en`, `uz` yoki `ru`: toolbar va xabarlar uchun. Standart: eng yaqin `lang` atributi, keyin ingliz tili. |
| `placeholder` | Bo'sh paytda ko'rinadigan matn. |
| `required`, `readonly`, `disabled` | Textarea'dagidek. |
| `format` | `html` (standart) yoki `json`: forma nima yuboradi. |
| `toolbar` | `none` toolbar'ni yashiradi. |
| `advanced` | Jadvallar, rasmlar, vazifalar ro'yxati, kod bloklari, `/` menyusi va formatlash bubble'i. Kerak bo'lganda yuklanadi. |
| `upload-url` | `advanced` bilan: rasmlar shu manzilga `POST` (`file` maydoni) bilan yuklanadi, manzil `{ "url": "…" }` qaytaradi. |

Saqlangan HTML'dagi jadval, rasm va vazifalar ro'yxati `advanced`'siz ham saqlanib qoladi; atribut faqat ularni yaratish va tahrirlash vositalarini qo'shadi.

## JavaScript

```ts
const field = document.querySelector('writeon-editor')

field.value // joriy HTML (format="json" bo'lsa, JSON)
field.value = '<p>Yangi matn</p>'
field.editor // to'liq Editor: command'lar, holat, getJSON()
field.upload = myUploadFunction // upload-url o'rniga, masalan header qo'shish uchun

field.addEventListener('input', () => {}) // har o'zgarishda
field.addEventListener('change', () => {}) // o'zgarishdan keyin chiqib ketganda
```

CSRF header kerak bo'lgan yuklash uchun (Laravel) `upload`'ga `@writeon/advanced`'dagi `fetchUploader({ url, headers })`'ni bering; [Rasmlarni yuklash](../recipes/upload-s3) sahifasiga qarang.

## Xavfsizlik: serverda tozalang

Forma HTML yuboradi, va **har kim** serveringizga muharrirsiz **istalgan HTML'ni** yubora oladi. Saqlashdan oldin uni aynan muharrir chiqaradigan narsalar ro'yxati (allowlist) bilan tozalang.

PHP'da, [symfony/html-sanitizer](https://symfony.com/doc/current/html_sanitizer.html) bilan (Laravel'da ham ishlaydi):

<<< @/snippets/l10n/uz/sanitizer.php

Maydonni saqlashdan oldin `writeon_sanitizer()->sanitize($request->input('body'))`'ni chaqiring. `writeon_sanitizer_config()` sozlamani qaytaradi, uni kengaytirish mumkin: [Video](../recipes/video#php-sanitizer) YouTube va Vimeo pleyerlarini shu yo'l bilan qo'shadi.

Bu sozlama muharrir chiqishiga va keng tarqalgan hujumlarga qarshi testdan o'tkazilgan.

Keyin saqlangan, tozalangan qiymatni kontent stillaringiz bor element ichida HTML sifatida chiqaring (`{!! $post->body !!}`). Vazifalar ro'yxatidagi checkbox saqlanmaydi (kontentdagi `<input>` xavfli); uning o'rniga CSS'da `li[data-checked="true"]`'ni stillang.

Node.js backend bo'lsa, `format="json"` yuboring va `@writeon/server`'dagi `validate()` va `toSafeHTML()`'dan foydalaning, [Xavfsizlik](./security) sahifasida yozilganidek.

## Livewire, Turbo va DOM'ni yangilaydigan boshqa vositalar

- **Livewire:** elementga (yoki o'ramiga) `wire:ignore` qo'shing, shunda Livewire har yangilanishda muharrir DOM'ini almashtirmaydi. Qiymatni formadan yoki `field.value` bilan o'qing.
- **Turbo / Hotwire:** shundayligicha ishlaydi. Turbo keshidan tiklangan sahifa oxirgi tahrirlangan matn bilan ochiladi.
- **htmx:** elementni almashtirish uning textarea'sidagi qiymat bilan yangi muharrirni ishga tushiradi.

## Cheklovlar

Element — standart kit bilan muharrir. Mention'lar, maxsus bloklar, shriftlar va ranglar uchun atribut yo'q: `field.editor`'dan yoki npm paketlaridan to'g'ridan-to'g'ri [framework'ingiz](./frameworks) bilan foydalaning.
