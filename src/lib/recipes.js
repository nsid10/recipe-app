// Sample recipes are JSON files in src/recipes/. Each file is one recipe.
// Later the same shape can be loaded from the database instead.
//
// Recipe shape:
//   id, title, servings, equipment[]
//   ingredients[]  { id, amount, name, group }
//   instructions[] { id, section, text }          the full text, as written in the source recipe
//   pages[]        { id, title, rows[] }          the short-hand card view
//     rows[]       { id, phase, ingredientIds[], label, action, minutes }
//   notes[]
const modules = import.meta.glob('../recipes/*.json', { eager: true, import: 'default' })

export const samples = Object.values(modules).sort((a, b) => a.title.localeCompare(b.title))

// Card rows for one page and phase ('prep' or 'cook'), in the order they are written.
export function rowsFor(page, phase) {
  return page.rows.filter((row) => row.phase === phase)
}

// Maps ingredient ids to ingredient objects, so cards can show amounts and names.
export function ingredientLookup(recipe) {
  return Object.fromEntries(recipe.ingredients.map((ing) => [ing.id, ing]))
}

export function newId(prefix = 'x') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}

export function blankRecipe() {
  return {
    id: newId('recipe'),
    title: 'New recipe',
    servings: 4,
    equipment: [],
    ingredients: [],
    instructions: [],
    pages: [{ id: newId('page'), title: 'Main', rows: [] }],
    notes: [],
  }
}

// 90 -> "1 h 30 min", 45 -> "45 min"
export function formatMinutes(minutes) {
  const total = Math.round(minutes)
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m ? `${h} h ${m} min` : `${h} h`
}
