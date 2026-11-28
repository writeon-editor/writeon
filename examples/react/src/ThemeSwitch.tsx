import { applyTheme, readTheme, type Theme, themeOptions } from 'example-shared/theme'
import { useEffect, useState } from 'react'

/** Light / dark / system, as a native radio group (arrow keys, screen readers work as usual). */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(readTheme)
  useEffect(() => applyTheme(theme), [theme])

  return (
    <fieldset className="flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
      <legend className="sr-only">Mavzu</legend>
      {themeOptions.map((option) => (
        <label
          key={option.value}
          className="cursor-pointer rounded-md px-2.5 py-1 text-sm text-zinc-600 has-checked:bg-white has-checked:text-zinc-900 has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-indigo-500 dark:text-zinc-400 dark:has-checked:bg-zinc-700 dark:has-checked:text-zinc-100"
        >
          <input
            type="radio"
            name="theme"
            value={option.value}
            checked={theme === option.value}
            onChange={() => setTheme(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  )
}
