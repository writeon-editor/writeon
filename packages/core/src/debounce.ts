/**
 * A debounced function with explicit control over pending calls.
 */
export interface Debounced<Args extends unknown[]> {
  (...args: Args): void
  /** Run the pending call now, if there is one. */
  flush(): void
  /** Drop the pending call without running it. */
  cancel(): void
  /** Whether a call is waiting to run. */
  readonly pending: boolean
}

/**
 * Delay `fn` until `wait` ms have passed without another call.
 * Only the arguments of the last call are used.
 *
 * Use it to throttle expensive work such as saving from `onChange`:
 *
 * @example
 * ```ts
 * const save = debounce((editor: Editor) => api.save(editor.getJSON()), 500)
 * createEditor({ onChange: save, ... })
 * window.addEventListener('beforeunload', () => save.flush())
 * ```
 */
export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  wait: number,
): Debounced<Args> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let lastArgs: Args | undefined

  const run = (): void => {
    const args = lastArgs
    timer = undefined
    lastArgs = undefined
    if (args) fn(...args)
  }

  const debounced = ((...args: Args): void => {
    lastArgs = args
    if (timer !== undefined) clearTimeout(timer)
    timer = setTimeout(run, wait)
  }) as Debounced<Args>

  debounced.flush = (): void => {
    if (timer === undefined) return
    clearTimeout(timer)
    run()
  }

  debounced.cancel = (): void => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    lastArgs = undefined
  }

  Object.defineProperty(debounced, 'pending', {
    get: (): boolean => timer !== undefined,
  })

  return debounced
}
