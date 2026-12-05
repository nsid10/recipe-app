// Logic that keeps card steps in step with the ingredient tables. No framework code here, so it
// can be tested with `npm test`.
//
// Each page has its own ingredient table. An ingredient can have a Prep action and a Cook action.
// Ingredients on a page that share the same action text are one step, so "Thinly slice" on the
// onion becomes one Prep step and "Fry until sweating" on ghee and onion becomes one Cook step.
// Those steps are "auto" rows. Rows added by hand (no `auto` flag) are never touched, so a step that
// uses ingredients from another page, or has no ingredients, still works.

export const PHASES = ['prep', 'cook']

export function newId(prefix = 'x') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}

const clean = (text) => (text ?? '').trim()
const sameText = (text) => clean(text).toLowerCase().replace(/\s+/g, ' ')

// The steps the ingredient table asks for, in order: [{ phase, action, ids }]
export function stepsFromIngredients(page) {
  const steps = []
  for (const phase of PHASES) {
    const byText = new Map()
    for (const ing of page.ingredients) {
      const text = clean(ing[phase])
      if (!text) continue
      const key = sameText(text)
      if (!byText.has(key)) {
        const step = { phase, action: text, ids: [] }
        byText.set(key, step)
        steps.push(step)
      }
      byText.get(key).ids.push(ing.id)
    }
  }
  return steps
}

// Returns the page's rows brought up to date with its ingredient table.
// Existing auto rows keep their id and minutes. New steps are placed after the step before them.
export function syncRows(page) {
  const steps = stepsFromIngredients(page)
  const claimed = new Set()
  const matched = steps.map((step) => {
    const row = page.rows.find(
      (r) =>
        r.auto &&
        !claimed.has(r.id) &&
        r.phase === step.phase &&
        r.ingredientIds.some((id) => step.ids.includes(id)),
    )
    if (row) claimed.add(row.id)
    return row ?? null
  })

  const rows = page.rows.filter((r) => !r.auto || claimed.has(r.id))
  steps.forEach((step, i) => {
    const row = matched[i]
    if (row) {
      row.ingredientIds = step.ids
      row.action = step.action
      return
    }
    const created = {
      id: newId('row'),
      phase: step.phase,
      ingredientIds: step.ids,
      label: '',
      action: step.action,
      minutes: null,
      auto: true,
    }
    matched[i] = created
    let at = rows.length
    let before = -1
    for (let j = i - 1; j >= 0; j--) {
      if (steps[j].phase === step.phase) {
        before = j
        break
      }
    }
    if (before >= 0) {
      at = rows.indexOf(matched[before]) + 1
    } else {
      const first = rows.findIndex((r) => r.phase === step.phase)
      if (first >= 0) at = first
    }
    rows.splice(at, 0, created)
  })
  return rows
}

export function allIngredients(recipe) {
  return recipe.pages.flatMap((page) => page.ingredients)
}

// Recipes saved before ingredients moved onto pages have one list with a group column.
// Each ingredient goes to the first page whose steps use it. Steps whose ingredients all live on that
// page become auto rows, with their action copied onto the ingredients.
export function normalizeRecipe(recipe) {
  if (!recipe || !Array.isArray(recipe.ingredients)) return recipe
  const out = structuredClone(recipe)
  const legacy = out.ingredients
  delete out.ingredients

  for (const page of out.pages) page.ingredients = []
  for (const ing of legacy) {
    const home = out.pages.find((page) => page.rows.some((row) => row.ingredientIds.includes(ing.id))) ?? out.pages[0]
    home.ingredients.push({ id: ing.id, amount: ing.amount ?? '', name: ing.name ?? '', prep: '', cook: '' })
  }

  for (const page of out.pages) {
    const here = new Map(page.ingredients.map((ing) => [ing.id, ing]))
    const used = new Set()
    for (const row of page.rows) {
      const text = clean(row.action)
      const key = `${row.phase}:${sameText(text)}`
      const ings = row.ingredientIds.map((id) => here.get(id))
      const fits = text && ings.length && ings.every((ing) => ing && !clean(ing[row.phase])) && !used.has(key)
      if (!fits) continue
      used.add(key)
      for (const ing of ings) ing[row.phase] = text
      row.auto = true
    }
    page.rows = syncRows(page)
  }
  return out
}
