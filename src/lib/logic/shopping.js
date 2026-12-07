// Builds a consolidated shopping list from a recipe's ingredients.
// The same ingredient listed in several places (for example garlic in a marinade and a sauce)
// becomes one line with the amounts added together. Units are converted through the table in
// units.js, so 1 Tbsp and 1 tsp add up to 4 tsp.
import { scaleAmount } from './amounts.js'
import { findUnit, unitByName, plainFractions, toNumber, tidyMeasure, LEADING } from './units.js'

// Words that describe how an ingredient is prepared, not what it is.
const DESCRIBERS = new Set([
  'minced', 'ground', 'chopped', 'sliced', 'diced', 'finely', 'grated',
  'large', 'medium', 'small', 'fresh', 'dried', 'kosher', 'of',
])

// "1 1/2 Tbsp" -> { qty: 1.5, unit: 'Tbsp', extra: '' }. No amount -> qty null.
// A range such as "2-3 cloves" is not added up: it stays as text.
export function parseAmount(amount) {
  const text = (amount ?? '').trim()
  const match = plainFractions(text).match(LEADING)
  if (!match || match[2]) return { qty: null, unit: '', extra: text }
  const [, first, , word = '', tail] = match
  const qty = toNumber(first)
  const known = word ? findUnit(word) : null
  // An unknown word after the number (such as "large") is part of the name, not a unit.
  if (word && !known) return { qty, unit: '', extra: `${word}${tail}`.trim() }
  return { qty, unit: known?.name ?? '', extra: tail.trim() }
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
      // Units of one kind (tsp, Tbsp, cup) are added in a common size; others are added per unit.
      const unit = unitByName(parsed.unit)
      const group = unit?.size ? unit.kind : parsed.unit
      const entry = item.totals.get(group) ?? { base: 0, unit }
      entry.base += parsed.qty * (unit?.size ?? 1)
      item.totals.set(group, entry)
    }
  }

  return [...items.values()].map((item) => {
    const lines = item.parts.length
    const sums = [...item.totals].map(([group, { base, unit }]) => {
      if (!unit?.size) return `${formatQty(base)}${group ? ` ${group}` : ''}`
      const shown = tidyMeasure(base / unit.size, unit)
      return `${formatQty(shown.value)} ${shown.unit.name}`
    })
    let label = sums.join(' + ')
    if (!label) label = item.plain.find(Boolean) ?? ''
    // Keep a note such as "(800g)" only when nothing was merged into the line.
    if (lines === 1 && item.parts[0].extra && item.parts[0].qty !== null) {
      label = `${label} ${item.parts[0].extra}`
    }
    const breakdown = lines > 1 ? item.parts.map((p) => scaleAmount(p.raw, 1)).filter(Boolean) : []
    return { key: item.key, name: item.name, label, lines, breakdown }
  })
}
