import { useEffect, useState } from 'react'

export type Theme = 'system' | 'light' | 'dark'
const KEY = 'dblp-theme'

function stored(): Theme {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

// index.html sets the first theme before the page is drawn. This keeps it up to date.
export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(stored)

  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const active = theme === 'system' ? (system.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = active
      const color = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      if (color) color.content = active === 'dark' ? '#141415' : '#fafafa'
    }
    apply()
    try {
      if (theme === 'system') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, theme)
    } catch {
      // The choice then lasts until the page is closed.
    }
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [theme])

  return [theme, setTheme]
}
