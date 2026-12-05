// Sample recipes are JSON files in src/samples/. Each file is one recipe.
// Later the same shape can be loaded from the database instead.
const modules = import.meta.glob('../samples/*.json', { eager: true, import: 'default' })

export const recipes = Object.values(modules).sort((a, b) => a.title.localeCompare(b.title))

// Steps for one page and phase, in the order they are written.
export function stepsFor(page, phase) {
  return page.steps.filter((step) => step.phase === phase)
}

// Maps ingredient ids to ingredient objects, so cards can show amounts and names.
export function ingredientLookup(recipe) {
  return Object.fromEntries(recipe.ingredients.map((ing) => [ing.id, ing]))
}
