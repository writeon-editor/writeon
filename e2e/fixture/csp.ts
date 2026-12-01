// Collect Content Security Policy violations for the CSP test.
declare global {
  interface Window {
    violations: string[]
  }
}
window.violations = []
document.addEventListener('securitypolicyviolation', (event) => {
  window.violations.push(`${event.violatedDirective} ${event.sourceFile}:${event.lineNumber}`)
})
await import('@writeon/element/style.css')
await import('@writeon/element')

export {}
