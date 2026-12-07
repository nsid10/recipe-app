// Where the app is, kept in the address bar so the back button and shared links work.
//   #/                          the contents page
//   #/chicken-massaman          the recipe as written ("Recipe" in the bar)
//   #/chicken-massaman/cook     Prep and Cook cards together; also: shop, edit
export const MODES = ['view', 'cook', 'shop', 'edit']

function parse() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const mode = MODES.includes(parts[1]) ? parts[1] : 'view'
  return { id: parts[0] ?? null, mode }
}

export const route = $state(parse())

window.addEventListener('hashchange', () => Object.assign(route, parse()))

export function href(id, mode = 'view') {
  if (!id) return '#/'
  return mode === 'view' ? `#/${id}` : `#/${id}/${mode}`
}

export function go(id, mode) {
  location.hash = href(id, mode)
}
