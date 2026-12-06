---
source: cbf2aaea
---

# Видео

`video()` из `@writeon/advanced/video` добавляет блоки видео. Документ никогда не хранит адрес плеера, только провайдера и видео:

```json
{
  "type": "video",
  "attrs": {
    "provider": "youtube",
    "id": "dQw4w9WgXcQ",
    "title": "День запуска",
    "start": 30
  }
}
```

Адрес плеера строит код провайдера в вашем приложении. Поэтому документ, даже поддельный и отправленный на ваш сервер, не может вставить в iframe на вашей странице другой сайт: в нём просто нет адреса, который можно подменить. `validate()` проверяет id по шаблону провайдера, а редактор проверяет его ещё раз, прежде чем показать плеер.

| Атрибут | Что это |
| --- | --- |
| `provider` | `name` настроенного провайдера: `'youtube'`, `'vimeo'` или ваш |
| `id` | видео у этого провайдера, по шаблону `id` провайдера |
| `title` | о чём видео, это читают скринридеры (`title` у iframe); `null`, пока его не напишут |
| `start` | с какой секунды начинать, или `null` |

## Подключение к редактору

```ts
import { video } from '@writeon/advanced/video'

createEditor({ extensions: [...basic(), advancedSchema(), video()], label: 'Post' })
```

Без параметров `video()` разрешает YouTube и Vimeo. Как и `advancedSchema()`, добавляйте его сразу (около 4 КБ) и используйте тот же массив на сервере, чтобы сохранённые видео всегда открывались.

В редакторе:

- **Видео показывает настоящий плеер.** Щелчок по невыбранному видео только выбирает его (чтобы перенести, удалить через `Backspace` или изменить); пока видео выбрано, плеер принимает щелчки и воспроизводит.
- **Вставьте адрес отдельно в пустой абзац** (`https://youtu.be/dQw4w9WgXcQ`), и он станет видео. Один `Mod-z` возвращает адрес. Адрес, вставленный в текст, остаётся ссылкой. `video({ paste: false })` отключает это.
- **Во вставленном HTML** сохраняются плееры ваших провайдеров: `<iframe class="ql-video">` из Quill, embed, скопированный с YouTube, `<video>` файлового провайдера. Любой другой `<iframe>` отбрасывается.

## В готовом kit {#in-the-default-kit}

Если в редакторе есть `video()`, `mountAdvanced()` / `<Advanced>` из kit добавляет всё для видео, включать ничего не нужно. Попробуйте ниже: нажмите кнопку **Видео** (или наберите `/video`), вставьте в поле ссылки `https://youtu.be/aqz-KE-bpKQ?t=30` и нажмите **Вставить**. Или вставьте этот адрес отдельно в пустую строку. Щёлкните по видео, чтобы выбрать его: панель над ним изменяет или удаляет его.

<Demo name="video-kit">

<<< @/snippets/l10n/ru/demo-video-kit.ts

</Demo>

- **Кнопка «Видео»** добавляет видео или изменяет выбранное. Диалог спрашивает ссылку и заголовок и перечисляет сайты, с которых может быть ссылка («Ссылка с сайтов: YouTube, Vimeo.»). Ссылка, которую не узнал ни один провайдер, отклоняется с этим списком, ничего не вставляется.
- **`/video`** открывает тот же диалог с клавиатуры.
- **Панель над выбранным видео**: **Изменить видео…** и **Удалить видео**. Из редактора до неё доходят через `Alt-F10`, `Escape` возвращает обратно.
- **При изменении** видны адрес видео (его страница из `watch()` провайдера) и заголовок. Если поменять только заголовок, провайдер, id и start остаются прежними, даже у провайдера с `insertable: false`; чтобы заменить видео, вставьте другую ссылку.
- `video: false` убирает всё это (`mountAdvanced(root, editor, { video: false })`, `<Advanced video={false} />` в React, `<Advanced :video="false" />` в Vue); вставка адресов и команды ниже продолжают работать.
- **Тексты** берутся из `messages` (`video`, `videoEdit`, `videoUrl`, `videoUrlHint`, `videoTitle`, `videoTitleHint`, `videoInvalid`, `videoInsert`, `videoSave`, `videoOptions`, `videoDelete`), на английском, узбекском и русском.

UI для видео — отдельный файл kit (с диалогом около 2,5 КБ), он загружается, только если в редакторе есть `video()`. В элементе `<writeon-editor>` видео нет, и этот файл в него не входит.

## Добавление видео из своего UI

**Своей кнопке** хватает одной команды: `insertVideoFromUrl()` вставляет видео по ссылке или возвращает `false`, если её не узнал ни один ваш провайдер. Попробуйте и ссылку, которая не ведёт на видео:

<Demo name="video-button">

<<< @/snippets/l10n/ru/demo-video-button.ts

</Demo>

Остальные команды:

<<< @/snippets/l10n/ru/video-commands.ts

`insertVideo()` ставит видео вместо пустого абзаца (в первой строке пункта списка — после него, потому что она должна остаться абзацем) или после абзаца с курсором (текст никогда не разрывается) и оставляет курсор в абзаце ниже. Возвращает `false` для ненастроенного провайдера, неподходящего id, `start`, который не является целым числом секунд, или заголовка длиннее 500 символов. Пробелы по краям заголовка убираются; пустой заголовок хранится как `null`.

`videoProviders(editor)` перечисляет настроенных провайдеров (`label` — для ваших меню), а `selectedVideo(editor)` возвращает атрибуты и позицию выбранного видео или `null`.

### Диалог в своём дизайне {#a-dialog-in-your-own-design}

`createVideoDialog()` из `@writeon/ui` (`useVideoDialog()` в `@writeon/react` и `@writeon/vue`) — это диалог kit без его оформления: состояние, проверки и доступность (фокус удерживается внутри, `Escape`, ошибка объявляется, подсказки читаются вместе с полями). Разметку рисуете вы и разворачиваете на ней prop getters:

::: code-group

<<< @/snippets/l10n/ru/video-dialog-react.tsx [React]

<<< @/snippets/l10n/ru/VideoDialog.vue [Vue]

:::

- `providers` в состоянии — названия провайдеров, которые можно добавлять, для подсказки.
- `apply()` (submit формы) проверяет ссылку вашими провайдерами и вставляет или обновляет видео; на неузнанной ссылке ставит `error` и оставляет диалог открытым.
- `getTitleProps()` — заголовок диалога; поле заголовка видео — `getTitleInputProps()`.
- Нужен `video()` в редакторе; без него `available` равен `false`, а кнопка отключена.

## YouTube и Vimeo

| Провайдер | Распознаваемые адреса | Плеер |
| --- | --- | --- |
| `youtube()` | `youtube.com/watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, `/live/`, на `www.`, `m.` и `youtube-nocookie.com`; `t=90`, `t=1m30s` или `start=` | `https://www.youtube-nocookie.com/embed/ID` |
| `vimeo()` | `vimeo.com/ID`, `vimeo.com/ID/HASH` (по ссылке), `vimeo.com/channels/…/ID`, `player.vimeo.com/video/ID?h=HASH`; `#t=1m5s` | `https://player.vimeo.com/video/ID?dnt=1` |

- `youtube({ noCookie: false })` воспроизводит с `www.youtube.com`. По умолчанию `youtube-nocookie.com` не ставит cookie, пока видео не запущено.
- `vimeo({ doNotTrack: false })` не добавляет `dnt=1`, который просит Vimeo не отслеживать зрителя.
- У видео Vimeo, доступного по ссылке, id сохраняет хеш: `76979871/abcdef1234`.

## Свои провайдеры {#your-own-providers}

`defineVideoProvider()` добавляет плеер другого сайта или видеофайлы на вашем сервере:

<<< @/snippets/l10n/ru/video-providers.ts

**Попробуйте.** В этом редакторе три провайдера: YouTube, Vimeo и «Our videos» — файлы на этом сайте. Под ним видно, что документ хранит для своих видео: только `provider` и `id` (и заголовок), адрес — никогда.

- Нажмите кнопку **Видео**: диалог перечисляет всех троих («Ссылка с сайтов: YouTube, Vimeo, Our videos.»).
- Вставьте `/videos/1.mp4`: его узнаёт «Our videos», и в документе хранится `{ "provider": "ours", "id": "1" }`. Адрес плеера `/videos/1.mp4` строит `src()`, то есть ваш код.
- Вставьте `https://youtu.be/aqz-KE-bpKQ`: его узнаёт YouTube.
- Вставьте `https://example.com/clip.mp4`: его не узнаёт ни один провайдер, поэтому ссылка отклоняется.

<Demo name="video-providers">

<<< @/snippets/l10n/ru/demo-video-providers.ts

</Demo>

| Поле | Для чего | Примечание |
| --- | --- | --- |
| `name` | хранится в документах | буквы, цифры, `-`, `_`; никогда не переименовывайте (см. ниже) |
| `label` | людям | меню, сообщения и название видео без заголовка («Rutube video») |
| `id` | допустимые id | `RegExp` с якорями `^…$`, без флагов `g` и `y`; иначе `defineVideoProvider()` выбрасывает ошибку |
| `fromUrl(url)` | адреса, которые вставляют или вводят | возвращает id, `{ id, start }` или `null`; получает весь текст, поэтому шаблон тоже ставьте с якорями |
| `embed(id, { start })` | плееры в iframe | адрес плеера; должен начинаться с `https://` |
| `kind: 'file'`, `src(id)`, `poster?(id)` | видеофайлы | воспроизводит `<video controls>`; `https://…` или путь на вашем сайте (`/videos/1.mp4`) |
| `watch?(id, { start })` | Markdown | страница видео; по умолчанию — адрес плеера |
| `insertable` | отключение провайдера | `false`: больше не предлагается при добавлении и вставке; сохранённые видео продолжают показываться |
| `sandbox`, `allow` | iframe | по умолчанию: скрипты, полный экран, всплывающие окна на сайт провайдера, без перехода вашей страницы |

**Правила, при которых сохранённые видео продолжают работать:**

- **Никогда не переименовывайте и не удаляйте провайдера.** `validate()` удаляет видео неизвестного провайдера, поэтому провайдер, убранный из массива, удалит все свои видео при следующем сохранении документа. Чтобы перестать его предлагать, оставьте его с `insertable: false`.
- **Пишите `id` строго.** Это единственная проверка между документом и адресом, который строит ваш `embed()`: `/^[0-9a-f]{32}$/` безопасен, а `/^.+$/` позволит id вроде `x/../../other` изменить адрес.
- **Используйте один массив в браузере и на сервере.** Провайдера, который есть только в редакторе, `validate()` удалит.
- **Адрес не на `https://`** (для файлов ещё и путь) отклоняется: видео показывается без плеера, при разработке выводится предупреждение.

## На сервере

<<< @/snippets/l10n/ru/video-server.ts

Что `validate()` делает с видео:

| В документе | Результат |
| --- | --- |
| настроенный провайдер и подходящий id | сохраняется |
| неподходящий id (`x/../y`, слишком длинный) | удаляется, `invalid-attr` «is not a YouTube id» |
| провайдер не из массива | удаляется, `invalid-attr`, затем `invalid-content` |
| `start` не целым числом секунд, заголовок длиннее 500 символов | удаляется, `invalid-attr`, затем `invalid-content` |

`toSafeHTML()` и `toHTML()` пишут:

```html
<div class="writeon-video" data-video-provider="youtube" data-video-id="dQw4w9WgXcQ" data-video-start="30">
  <iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=30" title="День запуска"
          loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen=""
          referrerpolicy="strict-origin-when-cross-origin"></iframe>
</div>

<!-- kind: 'file' -->
<div class="writeon-video" data-video-provider="cdn" data-video-id="1042">
  <video src="https://cdn.example.com/videos/1042.mp4" poster="https://cdn.example.com/videos/1042.jpg"
         controls="" preload="metadata" playsinline="" aria-label="Открытие магазина"></video>
</div>
```

Видео без заголовка получает `data-title-missing="true"` на `<div>`, а заголовком iframe становится название провайдера («YouTube video»), так что скринридеры всё равно его называют. Kit или ваш UI могут по этому атрибуту попросить настоящий заголовок, как с `data-alt-missing` у изображений. `fromHTML()` читает провайдера, id и start из атрибутов `data-video-*`, а не из адреса.

## Показ видео на сайте

**С сохранённым HTML** (`v-html`, `dangerouslySetInnerHTML`, Blade `{!! !!}` после санитайзера ниже) добавьте CSS, чтобы плеер занимал всю ширину:

```css
.article [data-video-provider] { margin: 1.5em 0; }
.article [data-video-provider] :is(iframe, video) {
  display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0;
}
```

**С JSON** выводите свой компонент. Берите адрес у провайдера и проверяйте id ещё раз, если JSON мог не пройти `validate()`:

::: code-group

<<< @/snippets/l10n/ru/video-react.tsx [React]

<<< @/snippets/l10n/ru/VideoPlayer.vue [Vue]

:::

## Content Security Policy

Разрешите хосты плееров в `frame-src` — и на страницах с редактором, и на страницах, где показываются документы:

```
Content-Security-Policy: frame-src https://www.youtube-nocookie.com https://player.vimeo.com;
```

- С `youtube({ noCookie: false })` разрешите вместо этого `https://www.youtube.com`.
- Добавьте хост каждого своего провайдера с iframe (`https://rutube.ru`).
- Для `kind: 'file'` разрешите хост файлов в `media-src`, а для постеров — в `img-src`: `media-src https://cdn.example.com; img-src https://cdn.example.com`.

## PHP-санитайзер

Если HTML сохраняет ваш PHP-бэкенд, расширьте конфигурацию со страницы [Веб-компонент](../guide/element#безопасность-очищаите-на-сервере) видео. `<iframe src>` сохраняется, только если в точности совпадает с адресом плеера одного из ваших провайдеров; `sandbox`, `allow` и `referrerpolicy` ставит сервер, что бы ни пришло на вход:

<<< @/snippets/l10n/ru/sanitizer-video.php

Вызывайте `writeon_video_sanitizer()->sanitize($html)` вместо `writeon_sanitizer()`. Эта конфигурация проверяется в CI Writeon на HTML, который выдаёт `video()`, и на атаках: iframe других сайтов, `../` в пути, `javascript:`, `srcdoc` и `sandbox`, разрешающий переход страницы.

- **Свои провайдеры с iframe:** добавьте в `WRITEON_VIDEO_SOURCES` шаблон с якорями `^…$`, который в точности совпадает с тем, что возвращает ваш `embed()`.
- **`kind: 'file'`:** разрешите и `<video>` с его адресами, например `->allowElement('video', ['src', 'poster', 'controls', 'preload', 'playsinline', 'aria-label'])` и санитайзер атрибутов вроде `WriteonVideoSource` для `src` и `poster` у `video`.

## Markdown

В Markdown нет плееров: `toMarkdown()` пишет ссылку на страницу видео, `[День запуска](https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s)`, или `[YouTube video](…)` без заголовка.

## Стили в редакторе

Редактор показывает тот же `<div class="writeon-video">`, с `ProseMirror-selectednode`, пока видео выбрано. В `style.css` kit эти правила есть; без него напишите свои:

```css
.writeon-video { margin: 1em 0; }
.writeon-video :is(iframe, video) {
  display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0;
}
.writeon-video.ProseMirror-selectednode {
  outline: 2px solid royalblue;
  outline-offset: 2px;
}
```
