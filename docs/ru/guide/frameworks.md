---
source: 82f1ce9c
---

# Другие фреймворки

Для React и Vue есть адаптеры (`@writeon/react`, `@writeon/vue`). Остальное тоже работает, без адаптера: ядро — обычный TypeScript без фреймворка внутри, а тулбар [kit по умолчанию](./kit) — обычный DOM. Чтобы подключить редактор к фреймворку, нужно четыре шага:

| Шаг | Что вызвать | Когда |
| --- | --- | --- |
| Создать | `createEditor({ extensions, label })` | Один раз на компонент. DOM пока не нужен. |
| Смонтировать | `editor.mount(element)` | Когда элемент существует, после первого рендера. |
| Читать состояние | `editor.subscribe(listener)` и `editor.getSnapshot()` | Когда UI показывает состояние редактора (активные mark'и, undo). |
| Уничтожить | `editor.destroy()` | Когда компонент исчезает. |

`subscribe()` вызывает listener **без значения**, не чаще раза за microtask, сколько бы изменений ни было. Новое состояние читайте через `getSnapshot()`: пока состояние не изменилось, он возвращает тот же объект, поэтому фреймворки могут сравнивать по ссылке.

Через эти шаги в любом фреймворке проходит каждый компонент (его *жизненный цикл*, lifecycle): он создаётся, появляется на странице, обновляется и исчезает. Пример ниже выполняет их вручную на обычном JavaScript, с логом:

- **Mount** показывает редактор. Документ уже был; mount только привязывает его к элементу.
- **Unmount**, затем снова **Mount**: текст и история `Ctrl+Z` (`⌘Z`) сохраняются.
- **Bold + italic** выполняет две команды подряд, а listener вызывается один раз.
- **Destroy** останавливает listener и освобождает редактор; использовать его снова нельзя.

<Demo name="lifecycle">

<<< @/snippets/l10n/ru/demo-lifecycle.ts

</Demo>

Примеры ниже собираются и тестируются в CI ([examples/svelte](https://github.com/writeon-editor/writeon/tree/main/examples/svelte), [examples/angular](https://github.com/writeon-editor/writeon/tree/main/examples/angular)).

## Svelte

Svelte 5. `createSubscriber` превращает `subscribe()` в реактивное значение; два action'а монтируют редактор и тулбар kit.

::: code-group

<<< @/snippets/l10n/ru/svelte-writeon.svelte.ts [writeon.svelte.ts]

<<< @/snippets/l10n/ru/svelte-App.svelte [App.svelte]

:::

Со stores Svelte вместо рун: `readable(editor.getSnapshot(), (set) => editor.subscribe(() => set(editor.getSnapshot())))`. Store должен передавать значение подписчикам, поэтому сам `editor` им не является.

## Angular

Angular 22, standalone и без zone.js (zoneless). Snapshot хранится в сигнале; `afterNextRender` монтирует редактор, когда шаблон уже в DOM.

::: code-group

<<< @/snippets/l10n/ru/angular-writeon.ts [writeon.ts]

<<< @/snippets/l10n/ru/angular-app.component.ts [app.component.ts]

:::

Добавьте `@writeon/kit/style.css` в `styles` в `angular.json`. В приложении, которое ещё использует zone.js, вызывайте `mount()` внутри `NgZone.runOutsideAngular()`: тогда собственные DOM-события редактора не запускают change detection на каждое нажатие клавиши, а сигнал всё равно обновляет представление.

## Solid, Lit и другие

Те же четыре шага, в жизненном цикле этого фреймворка:

| Фреймворк | Монтирование | Состояние | Уничтожение |
| --- | --- | --- | --- |
| Solid | `onMount` | `createSignal`, обновляется из `subscribe()` | `onCleanup` |
| Lit | `firstUpdated` | реактивное свойство, обновляется из `subscribe()` | `disconnectedCallback` |
| Обычный JavaScript | когда элемент существует | `subscribe()` | когда вы его удаляете |

Вариант на обычном JavaScript — на странице [Начало работы](./getting-started).

## Свой UI

Тулбар kit работает везде. Чтобы собрать свой, контроллеры [headless UI](./headless-ui) тоже подходят: `applyProps(element, props)` ставит их атрибуты и обработчики событий на ваши элементы, как в примере [на обычном JavaScript](./headless-ui#plain-javascript). Вызывайте его из `subscribe()` контроллера.

## Тестирование

Пакеты — только ES-модули. Vitest запускает их как есть. Jest нужен его ESM-режим: `node --experimental-vm-modules node_modules/jest/bin/jest.js`, а для тестов, которые монтируют редактор, — `testEnvironment: 'jsdom'`.
