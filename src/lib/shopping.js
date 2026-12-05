// Builds a consolidated shopping list from a recipe's ingredients.
// The same ingredient listed in several places (for example garlic in a marinade and a sauce)
// becomes one line with the amounts added together.

const UNITS = {
  tablespoon: 'Tbsp',
  tablespoons: 'Tbsp',
  tbsp: 'Tbsp',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  tsp: 'tsp',
  pound: 'pound',
  pounds: 'pound',
  lb: 'pound',
  lbs: 'pound',
  ounce: 'oz',
  ounces: 'oz',
  oz: 'oz',
  cup: 'cup',
  cups: 'cup',
}

// Words that describe how an ingredient is prepared, not what it is.
const DESCRIBERS = new Set([
  'minced', 'ground', 'chopped', 'sliced', 'diced', 'finely', 'grated',
  'large', 'medium', 'small', 'fresh', 'dried', 'kosher', 'of',
])

// "28 oz (800g)" -> { qty: 28, unit: 'oz', extra: '(800g)' }. No amount -> qty null.
export function parseAmount(amount) {
  const text = (amount ?? '').trim()
  const match = text.match(/^(\d+(?:\.\d+)?)\s*([A-Za-z]+)?\s*(.*)$/)
  if (!match) return { qty: null, unit: '', extra: text }
  const qty = Number(match[1])
  const rawUnit = match[2] ?? ''
  const known = UNITS[rawUnit.toLowerCase()]
  // An unknown word after the number (such as "large") is part of the name, not a unit.
  if (rawUnit && !known) return { qty, unit: '', extra: `${rawUnit} ${match[3]}`.trim() }
  return { qty, unit: known ?? '', extra: match[3].trim() }
}

// "garlic, minced" and "minced garlic" both become "garlic".
export function normalizeName(name) {
  const beforeComma = (name ?? '').split(',')[0].toLowerCase()
  const words = beforeComma.split(/\s+/).filter((word) => word && !DESCRIBERS.has(word))
  return words.join(' ') || beforeComma.trim()
}

export function formatQty(qty) {
  return String(Math.round(qty * 100) / 100)
}

// Returns [{ key, name, label, lines, breakdown }] in the order ingredients first appear.
// `label` is the combined amount ("3 Tbsp"). `breakdown` lists the original amounts when merged.
export function consolidate(ingredients) {
  const items = new Map()

  for (const ing of ingredients) {
    const key = normalizeName(ing.name)
    const parsed = parseAmount(ing.amount)
    let item = items.get(key)
    if (!item) {
      item = { key, name: ing.name, totals: new Map(), plain: [], parts: [] }
      items.set(key, item)
    }
    item.parts.push({ raw: (ing.amount ?? '').trim(), ...parsed })
    if (parsed.qty === null) {
      item.plain.push(parsed.extra)
    } else {
      item.totals.set(parsed.unit, (item.totals.get(parsed.unit) ?? 0) + parsed.qty)
    }
  }

  return [...items.values()].map((item) => {
    const lines = item.parts.length
    const sums = [...item.totals].map(([unit, qty]) => `${formatQty(qty)}${unit ? ` ${unit}` : ''}`)
    let label = sums.join(' + ')
    if (!label) label = item.plain.find(Boolean) ?? ''
    // Keep a note such as "(800g)" only when nothing was merged into the line.
    if (lines === 1 && item.parts[0].extra && item.parts[0].qty !== null) {
      label = `${label} ${item.parts[0].extra}`
    }
    const breakdown = lines > 1 ? item.parts.map((p) => p.raw).filter(Boolean) : []
    return { key: item.key, name: item.name, label, lines, breakdown }
  })
}
