// Light or dark. Until the toggle is used, the system setting decides; after that the choice is kept
// on this device. index.html applies the saved choice before the page paints, to avoid a flash.
const KEY = 'recipeApp.theme'
const query = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null

function saved() {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

class Theme {
  choice = $state(saved())
  systemDark = $state(query?.matches ?? false)

  constructor() {
    query?.addEventListener('change', (event) => (this.systemDark = event.matches))
  }

  get current() {
    return this.choice ?? (this.systemDark ? 'dark' : 'light')
  }

  toggle() {
    this.choice = this.current === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(KEY, this.choice)
    } catch {
      // Storage can be blocked; the choice lasts until the page is closed.
    }
  }
}

export const theme = new Theme()
