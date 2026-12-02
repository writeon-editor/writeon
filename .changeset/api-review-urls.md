---
"@writeon/html": minor
"@writeon/server": minor
---

`toHTML()`, `toSafeHTML()` and `validate()` take the allowed URL protocols from the `link()` extension you pass (`basic({ link: { protocols } })`), like the editor and `@writeon/markdown` already did. Before, they used the defaults unless you repeated the list in `urls.protocols`, so `validate()` silently removed links the editor allowed (for example `sms:`). `urls.protocols` still overrides.
