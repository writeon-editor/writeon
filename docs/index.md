---
layout: home

hero:
  name: Writeon
  text: An accessible rich text editor you can shape
  tagline: Headless and framework-agnostic, built on ProseMirror. Use our default kit or bring your own UI.
  image:
    src: /logo-icon.png
    alt: Writeon
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Default kit
      link: /guide/kit

features:
  - title: Headless
    details: Behaviour and accessibility as plain functions and prop getters. Your markup, your styles, or the ready-made kit.
  - title: Any framework
    details: A TypeScript core with thin React and Vue adapters. Works in plain JavaScript, with SSR and in SPAs.
  - title: Accessible
    details: WCAG 2.2 AA is a design goal. Toolbars, menus, dialogs and suggestion lists follow the WAI-ARIA patterns.
  - title: Small
    details: Tree-shakable functions and size budgets in CI. Advanced features load on demand, without losing the document or undo history.
  - title: Safe by default
    details: A JSON document format, URL rules in the schema, and a server package that validates and sanitizes what the browser sends.
  - title: Ready for AI assistants
    details: Every public function has JSDoc with examples, and every code sample on this site is type-checked.
---

<div class="vp-doc" style="max-width: 768px; margin: 0 auto; padding: 0 24px 48px">

## Live demo

The default kit with the advanced UI, exactly as you would install it.

<LiveEditor />

</div>
