---
source: 8819a555
---

# Kit по умолчанию

`@writeon/kit` — готовый интерфейс (kit) поверх headless-контроллеров: один CSS-файл, toolbar (панель инструментов) и расширенный интерфейс.

<LiveEditor />

## Использование

::: code-group

<<< @/snippets/l10n/ru/kit-react.tsx [React]

<<< @/snippets/l10n/ru/KitVue.vue [Vue]

<<< @/snippets/l10n/ru/kit-vanilla.ts [Vanilla]

:::

- `.writeon-root` — это рамка; `.writeon-content` оформляет документ (заголовки, списки, код, таблицы, списки задач, изображения, mention'ы) без Tailwind Typography.
- `<Toolbar>` / `mountToolbar()`: отмена/повтор, меню стиля текста, mark'и, списки, цитата, очистка форматирования, ссылка, всплывающие подсказки. Параметры: `messages`, `blockTypes`, `headingLevels`, `link`, `exclude`, `mobile`.
- `<Advanced>` / `mountAdvanced()` требует `advancedSchema()` в редакторе. Он включает расширенное поведение и добавляет:
  - кнопки изображения, таблицы, списка задач и блока кода в toolbar;
  - диалог изображения, а с `upload` — загрузку с устройства, перетаскиванием и вставкой;
  - slash menu (меню команд по `/`, параметр `slash`), mention'ы через `@` (`mentions`) и bubble — всплывающую панель у выделения (`bubble`).

Его код вынесен в отдельный чанк и загружается после монтирования.

## Тема

Каждый цвет, радиус скругления и шрифт — это CSS-переменная на `.writeon-root`:

```css
.writeon-root {
  --writeon-color-accent: #0d9488;
  --writeon-color-accent-soft: #ccfbf1;
  --writeon-color-accent-text: #115e59;
  --writeon-radius: 4px;
  --writeon-font: "Inter", sans-serif;
}
```

Тёмная тема следует системной. Чтобы выбрать тему явно, задайте `data-theme="dark"` или `data-theme="light"` на `.writeon-root` или любом предке.

Каждое правило kit имеет специфичность одного класса, поэтому сбросы CSS вроде preflight из Tailwind его не отменяют, а любое ваше правило с одним классом его переопределяет.

## На телефонах

На сенсорных экранах toolbar закрепляется над экранной клавиатурой, пока редактор в фокусе, и прокручивается по горизонтали. Bubble у выделения там отключён, потому что система показывает своё меню. Закрепление отключается через `mobile: false`.

## Размер

Около 3 КБ JavaScript и 3,5 КБ CSS (gzip) на toolbar и стили; расширенный интерфейс — около 11 КБ вместе с Floating UI, загружается по требованию.
