---
"@mfsv-rte/ui": minor
"@mfsv-rte/react": minor
"@mfsv-rte/vue": minor
"@mfsv-rte/advanced": minor
---

Add slash commands and mentions. `createSuggestionMenu({ char, items, label })` (and `useSuggestionMenu()` for React and Vue) opens an inline list after a typed character; focus stays in the editor, which gets `aria-controls`, `aria-activedescendant` and `aria-autocomplete`, while arrows, Enter/Tab and Escape drive the list and a live region announces the count. Items may load asynchronously; stale answers are ignored. `filterSuggestions()` helps with static lists. `advancedSchema()` gains an inline `mention` node and `@mfsv-rte/advanced` an `insertMention()` command.
