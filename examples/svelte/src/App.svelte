<script lang="ts">
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import '@writeon/kit/style.css'
import {
  editorContent,
  editorState,
  kitToolbar,
} from './writeon.svelte'

// One editor per component. It attaches to the DOM in editorContent.
const editor = createEditor({
  extensions: basic(),
  label: 'Svelte example',
  placeholder: 'Start writing…',
})
const state = editorState(editor)
const bold = $derived(state.current.marks.has('bold'))
</script>

<main>
  <h1>Writeon · Svelte</h1>
  <div class="writeon-root">
    <div use:kitToolbar={editor}></div>
    <div use:editorContent={editor} class="writeon-content"></div>
  </div>
  <p data-testid="status">
    Block: {state.current.block.type} ·
    Bold: {bold ? 'on' : 'off'} ·
    Undo: {state.current.canUndo ? 'yes' : 'no'}
  </p>
</main>

<style>
  main {
    max-width: 720px;
    margin: 40px auto;
    padding: 0 16px;
    font-family: system-ui, sans-serif;
  }
</style>
