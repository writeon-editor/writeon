import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  viewChild,
} from '@angular/core'
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { type KitToolbar, mountToolbar } from '@writeon/kit'
import { editorState } from './writeon'

@Component({
  selector: 'app-root',
  template: `
    <main>
      <h1>Writeon · Angular</h1>
      <div class="writeon-root">
        <div #toolbar></div>
        <div #content class="writeon-content"></div>
      </div>
      <p data-testid="status">
        Block: {{ state().block.type }} ·
        Bold: {{ bold() ? 'on' : 'off' }} ·
        Undo: {{ state().canUndo ? 'yes' : 'no' }}
      </p>
    </main>
  `,
  styles: `
    main {
      max-width: 720px;
      margin: 40px auto;
      padding: 0 16px;
      font-family: system-ui, sans-serif;
    }
  `,
})
export class AppComponent {
  private readonly toolbarHost =
    viewChild.required<ElementRef<HTMLElement>>('toolbar')
  private readonly contentHost =
    viewChild.required<ElementRef<HTMLElement>>('content')

  // One editor per component. It attaches to the DOM after the first
  // render, and the toolbar goes before the editor on destroy.
  readonly editor = createEditor({
    extensions: basic(),
    label: 'Angular example',
    placeholder: 'Start writing…',
  })
  readonly state = editorState(this.editor)
  readonly bold = computed(() => this.state().marks.has('bold'))

  constructor() {
    let toolbar: KitToolbar | undefined
    afterNextRender(() => {
      this.editor.mount(this.contentHost().nativeElement)
      toolbar = mountToolbar(
        this.toolbarHost().nativeElement,
        this.editor,
      )
    })
    inject(DestroyRef).onDestroy(() => {
      toolbar?.destroy()
      this.editor.destroy()
    })
  }
}
