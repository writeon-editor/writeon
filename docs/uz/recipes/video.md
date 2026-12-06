---
source: deb8fa6a
---

# Video

`@writeon/advanced/video`'dagi `video()` video bloklarini qo'shadi. Hujjatda pleyer manzili hech qachon saqlanmaydi, faqat qaysi provayder va qaysi video ekani saqlanadi:

```json
{ "type": "video", "attrs": { "provider": "youtube", "id": "dQw4w9WgXcQ", "title": "Ochilish kuni", "start": 30 } }
```

Pleyer manzilini ilovangizdagi provayder kodi yasaydi. Shuning uchun hujjat, hatto soxtalashtirilib serveringizga yuborilgan bo'lsa ham, sahifangizdagi iframe'ga boshqa saytni qo'ya olmaydi: unda o'zgartiriladigan manzilning o'zi yo'q. `validate()` id'ni provayder pattern'i bilan tekshiradi, muharrir esa pleyerni ko'rsatishdan oldin yana bir bor tekshiradi.

| Atribut | Nima |
| --- | --- |
| `provider` | siz sozlagan provayderning `name`'i: `'youtube'`, `'vimeo'` yoki o'zingizniki |
| `id` | shu provayderdagi video, provayderning `id` pattern'iga mos |
| `title` | video nima haqida ekani, screen reader'lar o'qiydi (iframe'ning `title`'i); kimdir yozmaguncha `null` |
| `start` | boshidan necha soniyadan boshlanishi yoki `null` |

## Muharrirga qo'shish

```ts
import { video } from '@writeon/advanced/video'

createEditor({ extensions: [...basic(), advancedSchema(), video()], label: 'Post' })
```

Parametrsiz `video()` YouTube va Vimeo'ga ruxsat beradi. `advancedSchema()` kabi uni boshidanoq qo'shing (taxminan 4 KB) va serverda ham shu massivni ishlating, shunda saqlangan videolar doim ochiladi.

Muharrirda:

- **Video haqiqiy pleyerini ko'rsatadi.** Tanlanmagan videoni bosish uni faqat tanlaydi (ko'chirish, `Backspace` bilan o'chirish yoki tahrirlash uchun); tanlangan paytda pleyer bosishni qabul qiladi va o'ynaydi.
- **Bo'sh paragrafga yolg'iz manzilni paste qiling** (`https://youtu.be/dQw4w9WgXcQ`), u videoga aylanadi. Bitta `Mod-z` uni yana manzilga qaytaradi. Matn ichiga paste qilingan manzil havola bo'lib qoladi. `video({ paste: false })` buni o'chiradi.
- **Paste qilingan HTML**'da provayderlaringiz pleyerlari saqlanadi: Quill'ning `<iframe class="ql-video">`'i, YouTube'dan nusxa olingan embed, file provayderining `<video>`'si. Boshqa har qanday `<iframe>` tashlab yuboriladi.

## O'z UI'ingizdan video qo'shish

<<< @/snippets/l10n/uz/video-commands.ts

`insertVideo()` videoni bo'sh paragraf o'rniga yoki kursor turgan paragrafdan keyin qo'yadi (matnni hech qachon bo'lmaydi) va kursorni pastdagi paragrafda qoldiradi. Sozlanmagan provayder, mos kelmaydigan id, butun soniya bo'lmagan `start` yoki 500 belgidan uzun sarlavha uchun `false` qaytaradi. Sarlavha chetidagi bo'shliqlar olib tashlanadi; bo'sh sarlavha `null` bo'lib saqlanadi.

`videoProviders(editor)` sozlangan provayderlarni beradi (`label` menyularingiz uchun), `selectedVideo(editor)` esa tanlangan videoning atributlari va o'rnini yoki `null` qaytaradi.

## YouTube va Vimeo

| Provayder | Taniladigan manzillar | Pleyer |
| --- | --- | --- |
| `youtube()` | `youtube.com/watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, `/live/`; `www.`, `m.` va `youtube-nocookie.com`'da; `t=90`, `t=1m30s` yoki `start=` | `https://www.youtube-nocookie.com/embed/ID` |
| `vimeo()` | `vimeo.com/ID`, `vimeo.com/ID/HASH` (unlisted), `vimeo.com/channels/…/ID`, `player.vimeo.com/video/ID?h=HASH`; `#t=1m5s` | `https://player.vimeo.com/video/ID?dnt=1` |

- `youtube({ noCookie: false })` o'rniga `www.youtube.com`'dan o'ynatadi. Standart `youtube-nocookie.com` video o'ynatilmaguncha cookie qo'ymaydi.
- `vimeo({ doNotTrack: false })` `dnt=1`'ni qo'shmaydi; `dnt=1` Vimeo'dan tomoshabinni kuzatmaslikni so'raydi.
- Unlisted Vimeo videoning id'si hash'ini ham saqlaydi: `76979871/abcdef1234`.

## O'z provayderlaringiz

`defineVideoProvider()` boshqa saytning pleyerini yoki o'z serveringizdagi video fayllarni qo'shadi:

<<< @/snippets/l10n/uz/video-providers.ts

| Maydon | Nima uchun | Izoh |
| --- | --- | --- |
| `name` | hujjatda saqlanadi | harf, raqam, `-`, `_`; hech qachon nomini o'zgartirmang (pastga qarang) |
| `label` | odamlar uchun | menyular, xabarlar va sarlavhasiz videoning nomi ("Rutube video") |
| `id` | qabul qilinadigan id'lar | `^…$` bilan bog'langan, `g` yoki `y` flag'siz `RegExp`; aks holda `defineVideoProvider()` xato tashlaydi |
| `fromUrl(url)` | odamlar paste qilgan yoki yozgan manzillar | id'ni, `{ id, start }`'ni yoki `null` qaytaradi; butun matnni oladi, shuning uchun pattern'ni ham bog'lang |
| `embed(id, { start })` | iframe pleyerlar | pleyer manzili; `https://` bilan boshlanishi shart |
| `kind: 'file'`, `src(id)`, `poster?(id)` | video fayllar | `<video controls>` o'ynatadi; `https://…` yoki saytingizdagi yo'l (`/videos/1.mp4`) |
| `watch?(id, { start })` | Markdown | videoning sahifasi; standart: pleyer manzili |
| `insertable` | provayderni o'chirish | `false`: qo'shishda va paste'da endi taklif qilinmaydi; saqlangan videolar ko'rinishda qoladi |
| `sandbox`, `allow` | iframe | standart: skriptlar, to'liq ekran, provayder saytiga pop-up'lar, sahifangizni boshqa joyga o'tkazish yo'q |

**Saqlangan videolar ishlashda davom etishi uchun qoidalar:**

- **Provayderning nomini o'zgartirmang va uni olib tashlamang.** `validate()` o'zi bilmagan provayderning videolarini olib tashlaydi, shuning uchun massivdan olib tashlangan provayder hujjat keyingi safar saqlanganda uning barcha videolarini o'chiradi. Taklif qilishni to'xtatish uchun uni `insertable: false` bilan qoldiring.
- **`id`'ni qat'iy yozing.** Hujjat bilan `embed()` yasaydigan manzil orasidagi yagona tekshiruv shu: `/^[0-9a-f]{32}$/` xavfsiz, `/^.+$/` esa `x/../../other` kabi id'ga manzilni o'zgartirishga yo'l qo'yadi.
- **Brauzerda ham, serverda ham bitta massivni ishlating.** Faqat muharrirda bo'lgan provayderni `validate()` olib tashlaydi.
- **`https://` bo'lmagan manzil** (fayllar uchun esa yo'l ham) rad etiladi: video pleyersiz ko'rinadi, ishlab chiqish paytida ogohlantirish chiqadi.

## Serverda

<<< @/snippets/l10n/uz/video-server.ts

`validate()` videolar bilan nima qiladi:

| Hujjatda | Natija |
| --- | --- |
| sozlangan provayder va unga mos id | saqlanadi |
| mos kelmaydigan id (`x/../y`, juda uzun) | olib tashlanadi, `invalid-attr` "is not a YouTube id" |
| massivda yo'q provayder | olib tashlanadi, `invalid-attr`, keyin `invalid-content` |
| butun soniya bo'lmagan `start`, 500 belgidan uzun sarlavha | olib tashlanadi, `invalid-attr`, keyin `invalid-content` |

`toSafeHTML()` va `toHTML()` shuni yozadi:

```html
<div class="writeon-video" data-video-provider="youtube" data-video-id="dQw4w9WgXcQ" data-video-start="30">
  <iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=30" title="Ochilish kuni"
          loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen=""
          referrerpolicy="strict-origin-when-cross-origin"></iframe>
</div>

<!-- kind: 'file' -->
<div class="writeon-video" data-video-provider="cdn" data-video-id="1042">
  <video src="https://cdn.example.com/videos/1042.mp4" poster="https://cdn.example.com/videos/1042.jpg"
         controls="" preload="metadata" playsinline="" aria-label="Do'kon ochilishi"></video>
</div>
```

Sarlavhasiz video `<div>`'da `data-title-missing="true"` oladi, iframe sarlavhasi esa provayder nomi bo'ladi ("YouTube video"), shuning uchun screen reader'lar uni baribir nomlaydi. Kit yoki o'z UI'ingiz bu atribut bo'yicha haqiqiy sarlavha so'rashi mumkin, rasmlardagi `data-alt-missing` kabi. `fromHTML()` provayder, id va start'ni manzildan emas, `data-video-*` atributlaridan o'qiydi.

## Saytingizda videolarni ko'rsatish

**Saqlangan HTML bilan** (`v-html`, `dangerouslySetInnerHTML`, quyidagi sanitizer'dan keyin Blade `{!! !!}`), pleyer kenglikni to'ldirishi uchun CSS qo'shing:

```css
.article [data-video-provider] { margin: 1.5em 0; }
.article [data-video-provider] :is(iframe, video) {
  display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0;
}
```

**JSON bilan** o'z komponentingizni chizing. Manzilni provayderdan oling, JSON `validate()`'dan o'tmagan bo'lishi mumkin bo'lsa, id'ni yana tekshiring:

<<< @/snippets/l10n/uz/video-react.tsx

## Content Security Policy

Muharrir bor sahifalarda ham, hujjatlar ko'rsatiladigan sahifalarda ham pleyer host'lariga `frame-src`'da ruxsat bering:

```
Content-Security-Policy: frame-src https://www.youtube-nocookie.com https://player.vimeo.com;
```

- `youtube({ noCookie: false })` bilan o'rniga `https://www.youtube.com`'ga ruxsat bering.
- O'z iframe provayderlaringizning har birining host'ini qo'shing (`https://rutube.ru`).
- `kind: 'file'` uchun fayllar host'iga `media-src`'da, poster'lar uchun `img-src`'da ruxsat bering: `media-src https://cdn.example.com; img-src https://cdn.example.com`.

## PHP sanitizer

PHP backend'ingiz HTML'ni saqlasa, [Web komponent](../guide/element#xavfsizlik-serverda-tozalang)'dagi sozlamani videolar bilan kengaytiring. `<iframe src>` faqat provayderlaringiz pleyer manzillaridan biri bilan aynan bir xil bo'lsa saqlanadi; `sandbox`, `allow` va `referrerpolicy`'ni kirish ma'lumotidan qat'i nazar server o'zi qo'yadi:

<<< @/snippets/l10n/uz/sanitizer-video.php

`writeon_sanitizer()` o'rniga `writeon_video_sanitizer()->sanitize($html)`'ni chaqiring. Bu sozlama Writeon CI'da `video()` chiqaradigan HTML bilan va hujumlar bilan sinaladi: boshqa saytlarning iframe'lari, yo'ldagi `../`, `javascript:`, `srcdoc` va sahifani boshqa joyga o'tkazishga ruxsat beradigan `sandbox`.

- **O'z iframe provayderlaringiz:** `WRITEON_VIDEO_SOURCES`'ga `embed()` qaytaradigan manzilga aynan mos, `^…$` bilan bog'langan pattern qo'shing.
- **`kind: 'file'`:** `<video>`'ga ham manzillari bilan ruxsat bering, masalan `->allowElement('video', ['src', 'poster', 'controls', 'preload', 'playsinline', 'aria-label'])` va `video`'ning `src` hamda `poster`'i uchun `WriteonVideoSource` kabi attribute sanitizer.

## Markdown

Markdown'da pleyer yo'q: `toMarkdown()` videoning sahifasiga havola yozadi, `[Ochilish kuni](https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s)`, sarlavhasiz bo'lsa `[YouTube video](…)`.

## Muharrirdagi stil

Muharrir xuddi shu `<div class="writeon-video">`'ni ko'rsatadi, tanlangan paytda unda `ProseMirror-selectednode` bo'ladi. Kit'ning `style.css`'ida bu qoidalar bor; usiz o'zingiz yozing:

```css
.writeon-video { margin: 1em 0; }
.writeon-video :is(iframe, video) {
  display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0;
}
.writeon-video.ProseMirror-selectednode { outline: 2px solid royalblue; outline-offset: 2px; }
```
