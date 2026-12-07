// The app's table of known kitchen measures (US), and how they convert into each other.
// Everything that reads an amount (the editor, scaling, the shopping list) goes through this table.
//
// Volume is measured in tsp and weight in oz, so `size` is "how many tsp (or oz) in one of these".
// Metric units are recognised, so "800 g" is read as a measure, but they have no `size`: nothing
// converts to or from them.

const DEFS = [
  { name: 'pinch', kind: 'volume', size: 1 / 16, aliases: ['pinch', 'pinches'] },
  { name: 'dash', kind: 'volume', size: 1 / 8, aliases: ['dash', 'dashes'] },
  { name: 'tsp', kind: 'volume', size: 1, aliases: ['tsp', 'tsps', 'teaspoon', 'teaspoons'] },
  { name: 'Tbsp', kind: 'volume', size: 3, aliases: ['tbsp', 'tbsps', 'tbs', 'tbl', 'tablespoon', 'tablespoons'] },
  { name: 'fl oz', kind: 'volume', size: 6, aliases: ['fl oz', 'floz', 'fluid ounce', 'fluid ounces'] },
  { name: 'cup', kind: 'volume', size: 48, aliases: ['cup', 'cups'] },
  { name: 'pint', kind: 'volume', size: 96, aliases: ['pint', 'pints', 'pt', 'pts'] },
  { name: 'quart', kind: 'volume', size: 192, aliases: ['quart', 'quarts', 'qt', 'qts'] },
  { name: 'gallon', kind: 'volume', size: 768, aliases: ['gallon', 'gallons', 'gal'] },
  { name: 'oz', kind: 'weight', size: 1, aliases: ['oz', 'ounce', 'ounces'] },
  { name: 'lbs', kind: 'weight', size: 16, aliases: ['lb', 'lbs', 'pound', 'pounds'] },
  { name: 'g', kind: 'metric', size: null, aliases: ['g', 'gram', 'grams'] },
  { name: 'kg', kind: 'metric', size: null, aliases: ['kg', 'kilogram', 'kilograms'] },
  { name: 'ml', kind: 'metric', size: null, aliases: ['ml', 'milliliter', 'milliliters'] },
  { name: 'l', kind: 'metric', size: null, aliases: ['l', 'liter', 'liters'] },
]

export const UNITS = DEFS
const BY_ALIAS = new Map(DEFS.flatMap((unit) => unit.aliases.map((alias) => [alias, unit])))
const BY_NAME = new Map(DEFS.map((unit) => [unit.name, unit]))

export function unitByName(name) {
  return BY_NAME.get(name) ?? null
}

// "Tbsp", "tablespoons", "FL. OZ" -> the table entry, or null when the word is not a measure.
export function findUnit(word) {
  const key = String(word ?? '').toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim()
  return BY_ALIAS.get(key) ?? null
}

// Converts between units of the same kind (tsp to Tbsp, oz to lbs). Null when they cannot convert.
export function convert(value, from, to) {
  if (!from?.size || !to?.size || from.kind !== to.kind) return null
  return (value * from.size) / to.size
}

const GLYPHS = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' }

// "1½ cup" -> "1 1/2 cup"
export function plainFractions(text) {
  let out = String(text ?? '')
  for (const [glyph, plain] of Object.entries(GLYPHS)) out = out.replace(new RegExp(`(\\d)${glyph}`, 'g'), `$1 ${plain}`).replace(glyph, plain)
  return out
}

export const NUMBER = String.raw`\d+\s+\d+\/\d+|\d+\/\d+|\d*\.\d+|\d+`
// number, optional range, then the first word (or "fl oz") that may be a unit
export const LEADING = new RegExp(
  String.raw`^\s*(${NUMBER})(?:\s*(?:-|–|to)\s*(${NUMBER}))?\s*(fl\.?\s*oz\b|fluid\s+ounces?\b|[A-Za-z]+)?\.?(.*)$`,
  'i',
)

export function toNumber(text) {
  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  const fraction = text.match(/^(\d+)\/(\d+)$/)
  if (fraction) return Number(fraction[1]) / Number(fraction[2])
  return Number(text)
}

const near = (value) => Math.abs(value - Math.round(value)) < 1e-6

// Picks the unit a person would measure with. 12 tsp becomes 1/4 cup, 9 tsp becomes 3 Tbsp,
// 4 tsp stays 4 tsp. `base` is the amount in tsp (volume) or oz (weight).
// Returns { value, unit }, or null when the kind has no such choice (metric, or no unit).
export function bestUnit(kind, base) {
  if (kind === 'volume') {
    const cups = base / 48
    if (cups >= 0.25 - 1e-9 && near(cups * 4)) {
      if (cups >= 16 - 1e-9 && near(cups / 16)) return { value: cups / 16, unit: BY_NAME.get('gallon') }
      if (cups >= 4 - 1e-9 && near(cups / 4)) return { value: cups / 4, unit: BY_NAME.get('quart') }
      return { value: cups, unit: BY_NAME.get('cup') }
    }
    if (base >= 3 - 1e-9 && near((base / 3) * 2)) return { value: base / 3, unit: BY_NAME.get('Tbsp') }
    return { value: base, unit: BY_NAME.get('tsp') }
  }
  if (kind === 'weight') {
    if (base >= 16 - 1e-9 && near((base / 16) * 4)) return { value: base / 16, unit: BY_NAME.get('lbs') }
    return { value: base, unit: BY_NAME.get('oz') }
  }
  return null
}

// Units that tidying may swap for another. Pinch, dash, fl oz, pint and weights stay as written.
const TIDY = new Set(['tsp', 'Tbsp', 'cup', 'quart', 'gallon'])

// Re-expresses a measure in the most natural unit of its kind: 3 tsp becomes 1 Tbsp.
export function tidyMeasure(value, unit) {
  if (!unit || !TIDY.has(unit.name)) return { value, unit }
  return bestUnit(unit.kind, value * unit.size) ?? { value, unit }
}

// Brackets and slashes that repeat the measure in another unit: "(800 g)", "/ 400g".
const REPEATED_BRACKET = new RegExp(String.raw`\s*\(\s*(?:${NUMBER})\s*(?:-|–|to)?\s*(?:${NUMBER})?\s*[A-Za-z. ]*\)`, 'gi')
const REPEATED_SLASH = new RegExp(String.raw`\s*\/\s*(?:${NUMBER})\s*[A-Za-z.]+.*$`, 'i')

// Corrects what was typed in the Amount box to the table: "2 pounds" -> "2 lbs", "1 tablespoon" -> "1 Tbsp",
// "28 oz (800 g)" -> "28 oz" (only one unit is kept). Text that is not a measure, such as "2" or
// "2 large", is left as typed.
export function normalizeAmount(text) {
  const original = String(text ?? '').trim()
  if (!original) return ''
  const match = plainFractions(original).match(LEADING)
  if (!match) return original
  const [, first, second, word, tail] = match
  const unit = word ? findUnit(word) : null
  if (!unit) return original
  const rest = tail.replace(REPEATED_BRACKET, '').replace(REPEATED_SLASH, '').trim()
  const quantity = second ? `${first.trim()}-${second.trim()}` : first.trim()
  return `${quantity} ${unit.name}${rest ? ` ${rest}` : ''}`
}
