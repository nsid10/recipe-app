// Logic that keeps card steps in step with the ingredient tables. No framework code here, so it
// can be tested with `npm test`.
//
// Each page has its own ingredient table. An ingredient can have a Prep action and a Cook action.
// A cell can be merged with the cell below it (like merging cells vertically in a spreadsheet):
// the ingredient lower down has `prepJoin` (or `cookJoin`) set and shares the action of the cell above.
// Each run of merged cells with an action is one card step. Those steps are "auto" rows.
// Rows added by hand (no `auto` flag) are never rebuilt, so a step that uses ingredients from another
// page, or has no ingredients, still works.

export const PHASES = ['prep', 'cook']
export const VERSION = 2

export function newId(prefix = 'x') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}

const clean = (text) => (text ?? '').trim()
const sameText = (text) => clean(text).toLowerCase().replace(/\s+/g, ' ')
const joinKey = (phase) => `${phase}Join`

// Runs of merged cells for one phase: [{ start, length }] covering every ingredient, in order.
export function runsOf(ingredients, phase) {
  const runs = []
  ingredients.forEach((ing, i) => {
    if (i > 0 && ing[joinKey(phase)]) runs[runs.length - 1].length += 1
    else runs.push({ start: i, length: 1 })
  })
  return runs
}

// The steps the ingredient table asks for, in order: [{ phase, action, ids }]
export function stepsFromIngredients(page) {
  const steps = []
  for (const phase of PHASES) {
    for (const run of runsOf(page.ingredients, phase)) {
      const members = page.ingredients.slice(run.start, run.start + run.length)
      const action = clean(members[0][phase])
      if (action) steps.push({ phase, action, ids: members.map((ing) => ing.id) })
    }
  }
  return steps
}

// Merge the cell at `index` with the one below it. If the upper cell is empty it takes the lower text.
export function mergeWithNext(ingredients, index, phase) {
  const run = runsOf(ingredients, phase).find((r) => index >= r.start && index < r.start + r.length)
  const below = run && ingredients[run.start + run.length]
  if (!below) return
  const first = ingredients[run.start]
  if (!clean(first[phase])) first[phase] = below[phase] ?? ''
  below[phase] = ''
  below[joinKey(phase)] = true
}

// Take the last ingredient out of the merged cell holding `index`. It keeps a copy of the action.
export function splitLast(ingredients, index, phase) {
  const run = runsOf(ingredients, phase).find((r) => index >= r.start && index < r.start + r.length)
  if (!run || run.length < 2) return
  const last = ingredients[run.start + run.length - 1]
  last[phase] = ingredients[run.start][phase] ?? ''
  last[joinKey(phase)] = false
}

// Auto rows go back to the order of the ingredient table. Hand-made rows keep their places.
export function naturalOrder(rows, page) {
  const position = (row) => {
    const at = row.ingredientIds.map((id) => page.ingredients.findIndex((ing) => ing.id === id)).filter((i) => i >= 0)
    return at.length ? Math.min(...at) : Infinity
  }
  const out = rows.slice()
  for (const phase of PHASES) {
    const slots = []
    rows.forEach((row, i) => {
      if (row.auto && row.phase === phase) slots.push(i)
    })
    const sorted = slots.map((i) => rows[i]).sort((a, b) => position(a) - position(b))
    slots.forEach((slot, n) => (out[slot] = sorted[n]))
  }
  return out
}

// Returns the page's rows brought up to date with its ingredient table.
// Existing auto rows keep their id and minutes. New steps are placed after the step before them.
// With `reset`, a custom step order (page.customOrder) is dropped and the natural order returns.
export function syncRows(page, reset = false) {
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

  let rows = page.rows.filter((r) => !r.auto || claimed.has(r.id))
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

  if (reset && page.customOrder) {
    rows = naturalOrder(rows, page)
    page.customOrder = false
  }
  return rows
}

export function allIngredients(recipe) {
  return recipe.pages.flatMap((page) => page.ingredients)
}

// Every Cook step must have a time filled in, because Cook turns it into a timer. 0 means the step
// needs no timer (for example "Add the chicken"). Returns the Cook rows that are still empty.
export function hasTime(row) {
  return row.minutes !== null && row.minutes !== '' && row.minutes !== undefined && Number(row.minutes) >= 0
}

export function cookStepsWithoutTime(recipe) {
  return recipe.pages.flatMap((page) => page.rows.filter((row) => row.phase === 'cook' && !hasTime(row)))
}

// Older saved recipes are brought up to the current shape:
//  1. one ingredient list with a group column -> an ingredient stack on each page
//  2. identical neighbouring Prep/Cook actions -> merged cells
// Each ingredient goes to the first page whose steps use it. Steps whose ingredients all live on that
// page become auto rows, with their action copied onto the ingredients.
export function normalizeRecipe(recipe) {
  if (!recipe) return recipe
  if (!Array.isArray(recipe.ingredients) && recipe.version >= VERSION) return recipe
  const out = structuredClone(recipe)

  if (Array.isArray(out.ingredients)) {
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
    }
  }

  for (const page of out.pages) {
    for (const phase of PHASES) {
      let top = '' // the action of the cell the neighbours below may merge into
      page.ingredients.forEach((ing, i) => {
        ing[phase] = ing[phase] ?? ''
        const text = sameText(ing[phase])
        if (i > 0 && text && text === top && !ing[joinKey(phase)]) {
          ing[joinKey(phase)] = true
          ing[phase] = ''
        } else if (!ing[joinKey(phase)] || i === 0) {
          top = text
        }
      })
    }
    page.rows = syncRows(page)
  }
  out.version = VERSION
  return out
}
