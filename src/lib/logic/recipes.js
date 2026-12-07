// Sample recipes are JSON files in src/recipes/. Each file is one recipe.
// Later the same shape can be loaded from the database instead.
//
// Recipe shape:
//   id, title, version (2), servings, equipment[]
//   instructions[] { id, section, text }          the full text, as written in the source recipe
//   pages[]        { id, title, ingredients[], rows[] }   one ingredient stack and its card steps
//     ingredients[] { id, amount, name, prep, cook, prepJoin?, cookJoin? }
//                  prep and cook are short actions, may be empty. prepJoin/cookJoin merge the cell into the
//                  one above, so a run of merged cells is one card step.
//     rows[]       { id, phase, ingredientIds[], label, action, minutes, auto? }
//                  auto rows are built from the ingredients' prep and cook text (see cards.js).
//                  Cook rows must have minutes (they become timers); prep minutes are optional.
//     page.customOrder is true after steps were reordered by hand; ingredient changes reset it.
//   notes[]
import { allIngredients, newId, VERSION } from './cards.js'

const modules = import.meta.glob('../../recipes/*.json', { eager: true, import: 'default' })

export const samples = Object.values(modules).sort((a, b) => a.title.localeCompare(b.title))

// Card rows for one page and phase ('prep' or 'cook'), in the order they are written.
export function rowsFor(page, phase) {
  return page.rows.filter((row) => row.phase === phase)
}

// Maps ingredient ids to ingredient objects, so cards can show amounts and names.
export function ingredientLookup(recipe) {
  return Object.fromEntries(allIngredients(recipe).map((ing) => [ing.id, ing]))
}

export { newId, allIngredients } from './cards.js'

export function blankRecipe() {
  return {
    id: newId('recipe'),
    title: 'New recipe',
    version: VERSION,
    servings: 4,
    equipment: [],
    instructions: [],
    pages: [{ id: newId('page'), title: 'Main', ingredients: [], rows: [] }],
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
