<script setup lang="ts">
// A live example with its code: tabs "Result" (the example running) and
// "Code" (the page's code block, given as the slot). The example is the file
// docs/snippets/demo-<name>.ts, the same file the code block shows, so what
// runs and what is shown are always the same code. It loads when it scrolls
// into view.
import { en, type Messages } from '@writeon/ui'
import ru from '@writeon/ui/locales/ru'
import uz from '@writeon/ui/locales/uz'
import { useData } from 'vitepress'
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

interface DemoModule {
  /** The page markup the example needs. */
  html: string
  /** Start the example in `root` (holding `html`); returns a clean-up function. */
  default(root: HTMLElement, messages: Messages): (() => void) | Promise<() => void>
}

const { name } = defineProps<{ name: string }>()
const modules = import.meta.glob<DemoModule>('../../snippets/demo-*.ts')
const { isDark, lang } = useData()

const TEXT = {
  en: {
    result: 'Result',
    code: 'Code',
    label: 'Example',
    loading: 'Loading…',
    failed: 'The example could not load.',
  },
  uz: {
    result: 'Natija',
    code: 'Kod',
    label: 'Misol',
    loading: 'Yuklanmoqda…',
    failed: 'Misolni yuklab bo‘lmadi.',
  },
  ru: {
    result: 'Результат',
    code: 'Код',
    label: 'Пример',
    loading: 'Загрузка…',
    failed: 'Не удалось загрузить пример.',
  },
} as const
const current = lang.value === 'uz' || lang.value === 'ru' ? lang.value : 'en'
const t = TEXT[current]
const messages: Messages = current === 'uz' ? uz : current === 'ru' ? ru : en

const id = useId()
const tab = ref<'result' | 'code'>('result')
const status = ref<'idle' | 'loading' | 'ready' | 'failed'>('idle')
const box = ref<HTMLElement>()
const stage = ref<HTMLElement>()
let cleanup: (() => void) | undefined
let observer: IntersectionObserver | undefined
let gone = false

// On the stage too, for a .writeon-root made later (<writeon-editor> makes its own).
const theme = (): void => {
  const value = isDark.value ? 'dark' : 'light'
  if (stage.value) stage.value.dataset.theme = value
  for (const root of stage.value?.querySelectorAll<HTMLElement>('.writeon-root') ?? [])
    root.dataset.theme = value
}
watch(isDark, theme)

async function start(): Promise<void> {
  if (status.value !== 'idle') return
  const load = modules[`../../snippets/demo-${name}.ts`]
  if (!load) {
    status.value = 'failed'
    console.error(`[docs] No example docs/snippets/demo-${name}.ts`)
    return
  }
  status.value = 'loading'
  try {
    const module = await load()
    if (gone || !stage.value) return
    // Constant markup from the repository's example file.
    stage.value.innerHTML = module.html
    theme()
    const stop = await module.default(stage.value, messages)
    if (gone) stop()
    else cleanup = stop
    status.value = 'ready'
  } catch (error) {
    console.error(error)
    status.value = 'failed'
  }
}

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    void start()
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer?.disconnect()
        void start()
      }
    },
    { rootMargin: '200px' },
  )
  if (box.value) observer.observe(box.value)
})

onBeforeUnmount(() => {
  gone = true
  observer?.disconnect()
  cleanup?.()
})

// Tabs (WAI-ARIA): arrows, Home and End move between them.
async function onKeydown(event: KeyboardEvent): Promise<void> {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
  if (!keys.includes(event.key)) return
  event.preventDefault()
  tab.value =
    event.key === 'Home'
      ? 'result'
      : event.key === 'End'
        ? 'code'
        : tab.value === 'result'
          ? 'code'
          : 'result'
  await nextTick()
  box.value?.querySelector<HTMLElement>(`#${id}-${tab.value}-tab`)?.focus()
}
</script>

<template>
  <div ref="box" class="demo">
    <div class="demo-tabs" role="tablist" :aria-label="t.label" @keydown="onKeydown">
      <button
        v-for="which in (['result', 'code'] as const)"
        :id="`${id}-${which}-tab`"
        :key="which"
        type="button"
        role="tab"
        class="demo-tab"
        :aria-selected="tab === which"
        :aria-controls="`${id}-${which}`"
        :tabindex="tab === which ? 0 : -1"
        @click="tab = which"
      >
        {{ t[which] }}
      </button>
    </div>
    <div
      :id="`${id}-result`"
      v-show="tab === 'result'"
      class="demo-result vp-raw"
      role="tabpanel"
      :aria-labelledby="`${id}-result-tab`"
    >
      <p v-if="status === 'loading' || status === 'idle'" class="demo-status">{{ t.loading }}</p>
      <p v-else-if="status === 'failed'" class="demo-status" role="alert">{{ t.failed }}</p>
      <div ref="stage" class="demo-stage" />
    </div>
    <div
      :id="`${id}-code`"
      v-show="tab === 'code'"
      class="demo-code"
      role="tabpanel"
      :aria-labelledby="`${id}-code-tab`"
    >
      <slot />
    </div>
  </div>
</template>

<style scoped>
.demo {
  margin: 16px 0 24px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}
.demo-tabs {
  display: flex;
  gap: 4px;
  padding: 0 12px;
  border-bottom: 1px solid var(--vp-c-divider);
}
.demo-tab {
  padding: 10px 12px 8px;
  border-bottom: 2px solid transparent;
  color: var(--vp-c-text-2);
  font-size: 14px;
  font-weight: 500;
}
.demo-tab[aria-selected='true'] {
  border-bottom-color: var(--vp-c-brand-1);
  color: var(--vp-c-text-1);
}
.demo-tab:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}
.demo-result {
  padding: 16px;
}
/* Plain form controls of an example (the kit's have classes): the docs reset them. */
.demo-stage :deep(:where(input, button, select):not([class], .writeon-root *)) {
  margin: 0 8px 8px 0;
  padding: 6px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font: inherit;
  font-size: 14px;
}
.demo-stage :deep(select:not([class], .writeon-root *)) {
  padding-inline-end: 28px;
  appearance: auto;
  margin-inline-start: 4px;
}
.demo-stage :deep(label:not([class], .writeon-root *)) {
  display: inline-block;
  margin: 0 12px 0 0;
  font-size: 14px;
}
.demo-stage :deep(button:not([class], .writeon-root *):hover:not(:disabled)) {
  border-color: var(--vp-c-brand-1);
}
.demo-stage :deep(button:not([class], .writeon-root *):disabled) {
  opacity: 0.5;
  cursor: not-allowed;
}
/* A toggle that is on, and a form's main button. */
.demo-stage :deep(button:not([class], .writeon-root *):where([aria-pressed='true'], [type='submit'])) {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  font-weight: 500;
}
.demo-stage > :deep(p) {
  min-height: 1.5em;
  margin: 8px 0;
  font-size: 14px;
}
.demo-stage > :deep(pre) {
  max-height: 240px;
  margin: 12px 0 0;
  padding: 10px 12px;
  overflow: auto;
  border-radius: 6px;
  background: var(--vp-code-block-bg);
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  line-height: 1.5;
  /* Long outputs (HTML, Markdown) wrap instead of scrolling sideways. */
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
/* <writeon-editor> has no margin of its own: space before what follows it. */
.demo-stage :deep(writeon-editor) {
  display: block;
  margin-bottom: 12px;
}
/* A text area of an example (e.g. a request body to edit): code-like. Not the
   one inside <writeon-editor>, which the element hides. */
.demo-stage :deep(textarea:not(.writeon-root *, writeon-editor *)) {
  display: block;
  box-sizing: border-box;
  width: 100%;
  margin: 0 0 8px;
  padding: 10px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  line-height: 1.5;
  resize: vertical;
}
.demo-stage :deep(textarea:not(.writeon-root *, writeon-editor *):focus-visible) {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
.demo-stage :deep(input:not([class], .writeon-root *)) {
  width: min(22rem, 100%);
}
.demo-stage :deep(:where(input, button, select):not([class], .writeon-root *):focus-visible) {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
.demo-status {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 14px;
}
.demo-code :deep(div[class*='language-']) {
  margin: 0;
  border-radius: 0 0 8px 8px;
}
</style>
