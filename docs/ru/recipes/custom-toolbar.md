---
source: 726c2218
---

# Собственный toolbar

Kit (готовый набор интерфейса) необязателен. С `@writeon/ui` вы сохраняете поддержку клавиатуры и ARIA, а разметку пишете сами — например, на Tailwind:

::: code-group

<<< @/snippets/l10n/ru/headless-react.tsx [React]

<<< @/snippets/l10n/ru/HeadlessToolbar.vue [Vue]

:::

Что даёт `getItemProps()`: `type="button"`, `aria-label`, `aria-pressed` для переключателей, `aria-keyshortcuts`, `disabled`, когда command (команду) здесь выполнить нельзя, перемещаемый (roving) `tabindex` и обработчики, которые сохраняют выделение в редакторе при нажатии кнопки.

Чтобы включить в навигацию стрелками что-то кроме кнопки command'а (кнопку ссылки, кнопку меню), используйте `getCustomItemProps(id, props)`.

Для обычного JavaScript см. [Headless UI](../guide/headless-ui#plain-javascript).

## Своё меню цвета

`useMenu()` даёт кнопку меню с той же поддержкой клавиатуры и ARIA, что и в kit. Стройте пункты из `textColors(editor)`, чтобы меню предлагало ровно те цвета, которые принимает редактор:

::: code-group

<<< @/snippets/l10n/ru/color-menu-react.tsx [React]

<<< @/snippets/l10n/ru/ColorMenu.vue [Vue]

:::

- `isActive` делает каждый пункт выбором (`menuitemradio`), отмечен первый активный.
- `useEditorState()` перерисовывает кнопку, когда меняется цвет в выделении.
- То же работает для шрифтов (`fontFamilies`, `setFontFamily`, `activeFontFamily`) и выравнивания (`setTextAlign`, `activeTextAlign`).
