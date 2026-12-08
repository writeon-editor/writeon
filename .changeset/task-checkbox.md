---
'@writeon/advanced': patch
---

An unchecked task item no longer shows a checked checkbox before the advanced behaviour is loaded (its checkbox got `checked="false"`, which a browser treats as checked). `toHTML()` was not affected.
