/** Protocols allowed in links unless configured otherwise. */
export const DEFAULT_PROTOCOLS: readonly string[] = ['http', 'https', 'mailto', 'tel']

/**
 * Whether `href` is safe to put in a link.
 *
 * Absolute URLs must use one of `protocols`. Relative URLs (`/path`, `#id`,
 * `page.html`) are allowed. Control characters and whitespace are removed
 * before the check, because browsers ignore them in the scheme
 * (`java\tscript:` runs as `javascript:`).
 */
export function isAllowedUrl(
  href: string,
  protocols: readonly string[] = DEFAULT_PROTOCOLS,
): boolean {
  if (typeof href !== 'string') return false
  const cleaned = href.replace(/[\u0000-\u001f\u007f-\u009f\s]/g, '')
  if (cleaned === '') return false
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(cleaned)
  if (!scheme) return true
  const name = (scheme[1] as string).toLowerCase()
  return protocols.some((p) => p.toLowerCase() === name)
}
