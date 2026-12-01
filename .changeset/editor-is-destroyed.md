---
"@writeon/core": minor
"@writeon/ui": patch
---

`editor.isDestroyed` tells whether `destroy()` was called. The headless toolbar uses it: destroying the editor in the same tick as the first toolbar render (tests, mount-then-unmount) no longer throws "This editor was destroyed" from the toolbar's deferred refresh.
