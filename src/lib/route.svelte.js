// Where the app is, kept in the address bar so the back button and shared links work.
//   #/                          the contents page
//   #/chicken-massaman          full recipe
//   #/chicken-massaman/cards    short-hand card view
//   #/chicken-massaman/cook     also: prep, shop, edit
export const MODES = ['view', 'prep', 'cook', 'shop', 'edit']

function parse() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const mode = MODES.includes(parts[1]) ? parts[1] : 'view'
  const sub = mode === 'view' && parts[2] === 'cards' ? 'cards' : 'recipe'
  return { id: parts[0] ?? null, mode, sub }
}

export const route = $state(parse())

window.addEventListener('hashchange', () => Object.assign(route, parse()))

export function href(id, mode = 'view', sub = 'recipe') {
  if (!id) return '#/'
  const tail = mode === 'view' ? (sub === 'cards' ? '/view/cards' : '') : `/${mode}`
  return `#/${id}${tail}`
}

export function go(id, mode, sub) {
  location.hash = href(id, mode, sub)
}
