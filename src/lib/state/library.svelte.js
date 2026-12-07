// The recipe library: the bundled sample recipes plus any edits and new recipes.
// Edits are kept in this browser's localStorage until recipes move to a database.
import { samples, blankRecipe } from '../logic/recipes.js'
import { normalizeRecipe } from '../logic/cards.js'
import { normalizeAmount } from '../logic/units.js'

const KEY = 'recipeApp.recipes.v1'

// Amounts saved before the units table existed ("1 pound", "28 oz (800g)") are corrected to it.
function tidyAmounts(recipe) {
  for (const page of recipe.pages ?? []) {
    for (const ing of page.ingredients ?? []) ing.amount = normalizeAmount(ing.amount)
  }
  return recipe
}

function read() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    if (!value || typeof value !== 'object') return {}
    // Recipes saved by an older version are brought up to the current shape.
    return Object.fromEntries(Object.entries(value).map(([id, recipe]) => [id, tidyAmounts(normalizeRecipe(recipe))]))
  } catch {
    return {}
  }
}

function write(value) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // Storage can be blocked (private windows); the app still works for this visit.
  }
}

class Library {
  stored = $state(read())
  sampleIds = new Set(samples.map((sample) => sample.id))

  // Samples first (with any edits applied), then recipes the user created.
  get list() {
    const fromSamples = samples.map((sample) => this.stored[sample.id] ?? sample)
    const custom = Object.values(this.stored).filter((recipe) => !this.sampleIds.has(recipe.id))
    return [...fromSamples, ...custom]
  }

  get(id) {
    return this.list.find((recipe) => recipe.id === id) ?? null
  }

  isSample(id) {
    return this.sampleIds.has(id)
  }

  isEdited(id) {
    return this.sampleIds.has(id) && id in this.stored
  }

  save(recipe) {
    this.stored[recipe.id] = recipe
    write($state.snapshot(this.stored))
  }

  // Puts a sample recipe back to the version that ships with the app.
  reset(id) {
    delete this.stored[id]
    write($state.snapshot(this.stored))
  }

  // Only recipes the user created can be deleted.
  remove(id) {
    if (this.sampleIds.has(id)) return
    delete this.stored[id]
    write($state.snapshot(this.stored))
  }

  create() {
    const recipe = blankRecipe()
    this.save(recipe)
    return recipe.id
  }
}

export const library = new Library()
