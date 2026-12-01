// The <writeon-editor> page. Tests put their own markup into #app, then
// call window.loadElement(): the markup is there before the element is
// defined, as on a server-rendered page.
import '@writeon/element/style.css'

declare global {
  interface Window {
    loadElement: () => Promise<void>
  }
}
window.loadElement = async () => {
  await import('@writeon/element')
}

export {}
