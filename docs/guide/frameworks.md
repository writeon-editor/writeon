---
description: "Use Writeon in Svelte, Angular or any other framework: four lifecycle steps, with tested examples."
---

# Other frameworks

React and Vue have adapters (`@writeon/react`, `@writeon/vue`). Everything else works too, without one: the core is plain TypeScript with no framework inside, and the [default kit](./kit) toolbar is plain DOM. Connecting the editor to a framework takes four steps:

| Step | What to call | When |
| --- | --- | --- |
| Create | `createEditor({ extensions, label })` | Once per component. No DOM needed yet. |
| Mount | `editor.mount(element)` | When the element exists, after the first render. |
| Read state | `editor.subscribe(listener)` and `editor.getSnapshot()` | Whenever the UI shows editor state (active marks, undo). |
| Destroy | `editor.destroy()` | When the component goes away. |

`subscribe()` calls the listener **without a value**, at most once per microtask, however many changes happened. Read the new state with `getSnapshot()`: it returns the same object until the state changes, so frameworks can compare by reference.

These are the steps every component goes through in any framework (its *lifecycle*): it is created, appears on the page, updates, and goes away. The example below runs them by hand in plain JavaScript, with a log:

- **Mount** shows the editor. The document was already there; mount only attaches it to the element.
- **Unmount**, then **Mount** again: the text and `Ctrl+Z` (`⌘Z`) history are kept.
- **Bold + italic** runs two commands in a row, and the listener is called once.
- **Destroy** stops the listener and releases the editor; it cannot be used again.

<Demo name="lifecycle">

<<< @/snippets/demo-lifecycle.ts

</Demo>

The examples below are built and tested in CI ([examples/svelte](https://github.com/writeon-editor/writeon/tree/main/examples/svelte), [examples/angular](https://github.com/writeon-editor/writeon/tree/main/examples/angular)).

## Svelte

Svelte 5. `createSubscriber` turns `subscribe()` into a reactive value; two actions mount the editor and the kit toolbar.

::: code-group

<<< @/../examples/svelte/src/writeon.svelte.ts [writeon.svelte.ts]

<<< @/../examples/svelte/src/App.svelte [App.svelte]

:::

With Svelte stores instead of runes: `readable(editor.getSnapshot(), (set) => editor.subscribe(() => set(editor.getSnapshot())))`. A store must pass its value to its subscribers, which is why `editor` itself is not one.

## Angular

Angular 22, standalone and zoneless. A signal holds the snapshot; `afterNextRender` mounts the editor once the template is in the DOM.

::: code-group

<<< @/../examples/angular/src/app/writeon.ts [writeon.ts]

<<< @/../examples/angular/src/app/app.component.ts [app.component.ts]

:::

Add `@writeon/kit/style.css` to `styles` in `angular.json`. In an app that still uses zone.js, call `mount()` inside `NgZone.runOutsideAngular()`: the editor's own DOM events then do not run change detection on every keystroke, and the signal still updates the view.

## Solid, Lit and others

The same four steps, in that framework's lifecycle:

| Framework | Mount | State | Destroy |
| --- | --- | --- | --- |
| Solid | `onMount` | `createSignal`, set from `subscribe()` | `onCleanup` |
| Lit | `firstUpdated` | a reactive property, set from `subscribe()` | `disconnectedCallback` |
| Plain JavaScript | when the element exists | `subscribe()` | when you remove it |

See [Getting started](./getting-started#your-first-editor) for the plain JavaScript version.

## Your own UI

The kit toolbar works everywhere. To build your own, the [headless UI](./headless-ui) controllers do too: `applyProps(element, props)` puts their attributes and event handlers on your elements, as in its [plain JavaScript](./headless-ui#plain-javascript) example. Call it from the controller's `subscribe()`.

## Testing

The packages are ES modules only. Vitest runs them as they are. Jest needs its ESM mode: `node --experimental-vm-modules node_modules/jest/bin/jest.js`, with `testEnvironment: 'jsdom'` for tests that mount an editor.
