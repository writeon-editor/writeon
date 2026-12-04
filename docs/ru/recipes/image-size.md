---
source: 4e813b5c
---

# Размер изображений

Узел изображения хранит `width` и `height` в пикселях. Это размер, в котором изображение показывается, а не размер файла: файл никогда не меняется. Изменение размера меняет только эти два числа, поэтому работает с любой загрузкой и любым сохранённым документом.

| Как | Для кого | Что делает |
| --- | --- | --- |
| Ручки (`imageResize()`) | мышь, сенсорный экран, перо | Потяните угол или сторону выбранного изображения |
| `resizeImage(scale)` в меню | клавиатура и все остальные | Исходный размер, 75%, 50%, 25% от исходного |
| `updateImage({ width, height })` | ваш собственный UI | Любой размер, который вы вычислите |

## С kit

Ничего добавлять не нужно: `<Advanced>` / `mountAdvanced()` включает ручки, а кнопка «Изображение» в toolbar, пока изображение выбрано, становится меню:

- **Изменить изображение…** открывает диалог (адрес и альтернативный текст).
- **Исходный размер**, **75 %**, **50 %**, **25 %** задают изображению эту долю исходного размера. Текущий размер отмечен; после свободного перетаскивания не отмечен ни один.

Доступное имя кнопки называет текущий размер («Параметры изображения: 50 %»). Когда изображение не выбрано, кнопка, как и раньше, добавляет новое.

Чтобы оставить меню, но убрать ручки (например, размеры только из готовых вариантов), передайте `imageResize: false`:

```tsx
<Advanced editor={editor} imageResize={false} />
```

Тексты лежат в `Messages` (`imageOptions`, `imageOriginalSize`, `imageScale` с `{percent}`) и переведены в `uz` и `ru`.

## Перетаскивание ручек

Выберите изображение (щёлкните по нему): ручки появятся в каждом углу и на левой и правой сторонах.

- **Любая ручка меняет размер, сохраняя пропорции.** Наружу — шире, внутрь — уже. Угол следует за тем направлением, по которому указатель сдвинулся больше (по горизонтали или по вертикали); боковая ручка — за горизонтальным сдвигом.
- **Во время перетаскивания виден размер:** «320 × 240 · 80%» (пиксели и доля исходной ширины).
- **Прилипание:** к исходному размеру, к 75%, 50% и 25% от него и к ширине редактора, если подойти ближе 8 пикселей. Зажмите `Alt` (`Option` на Mac), чтобы тянуть свободно.
- **Двойной щелчок по ручке** возвращает исходный размер.
- Изображение следует за указателем; документ меняется один раз, когда вы отпускаете. Один `Mod-z` отменяет всё изменение. `Escape` во время перетаскивания отменяет его.
- Ширина остаётся между `minWidth` (по умолчанию 32 пикселя) и меньшим из исходной ширины изображения и ширины редактора, поэтому изображение никогда не растягивается больше своих пикселей.
- В режиме только для чтения ручек нет.

## Без kit

Добавьте в редактор `imageResize()`, а в своё меню — размеры через `resizeImage()`:

<<< @/snippets/l10n/ru/image-resize.ts

`resizeImage(scale)` берёт исходный размер у загруженного изображения, поэтому ему нужен смонтированный редактор: пока изображение не выбрано или ещё загружается, он возвращает `false` (и `editor.can()` отвечает «нет»). `activeImageScale(editor)` возвращает текущую ширину как долю исходной, округлённую до двух знаков (`0.5`), или `null`; сравните её со своими значениями, чтобы отметить текущий размер.

Меню с той же поддержкой клавиатуры и ARIA, что и в kit:

::: code-group

<<< @/snippets/l10n/ru/image-size-menu-react.tsx [React]

<<< @/snippets/l10n/ru/ImageSizeMenu.vue [Vue]

:::

### Стили ручек

`imageResize()` выводит выбранное изображение так:

```html
<div class="writeon-image ProseMirror-selectednode" contenteditable="false">
  <img src="…" alt="…" width="400" height="300">
  <span class="writeon-image-size" aria-hidden="true">320 × 240 · 80%</span>
  <span class="writeon-image-handle" data-handle="nw" aria-hidden="true"></span>
  <!-- ne, sw, se (углы), w, e (стороны) -->
</div>
```

Во время перетаскивания на обёртке стоит `data-resizing` (его значение — имя ручки: `se`, `w`…). В `style.css` kit эти правила уже есть; без него напишите свои:

```css
.writeon-image { position: relative; width: fit-content; max-width: 100%; }
.writeon-image img { display: block; max-width: 100%; height: auto; }
.writeon-image-handle {
  display: none;
  position: absolute; width: 14px; height: 14px; border-radius: 50%;
  background: royalblue;
  touch-action: none; /* на сенсорных экранах — перетаскивание, а не прокрутка */
}
.writeon-image-handle[data-handle="nw"] { top: -7px; left: -7px; cursor: nwse-resize; }
.writeon-image-handle[data-handle="ne"] { top: -7px; right: -7px; cursor: nesw-resize; }
.writeon-image-handle[data-handle="sw"] { bottom: -7px; left: -7px; cursor: nesw-resize; }
.writeon-image-handle[data-handle="se"] { bottom: -7px; right: -7px; cursor: nwse-resize; }
.writeon-image-handle:is([data-handle="w"], [data-handle="e"]) {
  top: 50%; width: 8px; height: 32px; transform: translateY(-50%); cursor: ew-resize;
}
.writeon-image-handle[data-handle="w"] { left: -4px; }
.writeon-image-handle[data-handle="e"] { right: -4px; }
[contenteditable="true"] .ProseMirror-selectednode > .writeon-image-handle,
.writeon-image[data-resizing] > .writeon-image-handle { display: block; }

.writeon-image-size {
  display: none;
  position: absolute; top: 8px; right: 8px; padding: 2px 8px;
  background: rgb(0 0 0 / 0.75); color: #fff; font-size: 12px;
  pointer-events: none;
}
.writeon-image[data-resizing] > .writeon-image-size { display: block; }
```

Ручки и размер скрыты от экранных дикторов (`aria-hidden`) и не получают фокус по Tab: фокус остаётся в редакторе. Поэтому пользователям клавиатуры нужны размеры в меню.

## Тот же размер на вашем сайте

В HTML размер записан атрибутами, как и до изменения:

```html
<img src="/uploads/cat.png" alt="A cat" width="200" height="150">
```

Благодаря им браузер резервирует место до загрузки изображения, и страница не прыгает. Добавьте этот CSS туда, где показываете документы, чтобы широкое изображение помещалось на экране телефона и сохраняло пропорции:

```css
.article img { max-width: 100%; height: auto; }
```

Без `height: auto` изображение, суженное `max-width`, сохраняет атрибут `height` и выглядит сплющенным.

На сервере `validate()` принимает `width` и `height` как целые числа от 1 до 20000 (или `null`), а всё остальное сообщает в `removed` (`invalid-attr`). Конфигурация PHP-санитайзера на странице [Веб-компонент](../guide/element#безопасность-очищаите-на-сервере) сохраняет оба атрибута у `<img>`.
