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

// Cup sizes a cook has a measure for: thirds, halves and quarters.
function snapToCup(cups, tolerance) {
  let best = null
  for (const parts of [3, 4]) {
    const candidate = Math.round(cups * parts) / parts
    if (best === null || Math.abs(candidate - cups) < Math.abs(best - cups)) best = candidate
  }
  return Math.abs(best - cups) <= tolerance + 1e-9 ? best : null
}

// Volumes in tsp, Tbsp and cup are shown the way a cook measures them. `tsp` is the amount in tsp.
//   under 3 tsp           stays in tsp
//   3 tsp                 1 Tbsp;  4.5 tsp  1.5 Tbsp;  other amounts up to 6 tsp stay in tsp
//   6 tsp and up          Tbsp, to the nearest 0.5
//   over 4 Tbsp           the nearest third, half or quarter cup, if it is within 0.5 Tbsp
//   over 8 Tbsp           always cups (a third or quarter when close, else the plain decimal)
export function bestVolume(tsp) {
  const Tbsp = BY_NAME.get('Tbsp')
  const cup = BY_NAME.get('cup')
  const tbsp = tsp / 3
  if (tbsp > 4 + 1e-9) {
    const snapped = snapToCup(tsp / 48, 1.5 / 48)
    if (snapped !== null) return { value: snapped, unit: cup }
    if (tbsp > 8 + 1e-9) return { value: tsp / 48, unit: cup }
  }
  if (tsp >= 6 - 1e-9) return { value: Math.round(tbsp * 2) / 2, unit: Tbsp }
  if (Math.abs(tsp - 3) < 1e-9 || Math.abs(tsp - 4.5) < 1e-9) return { value: tbsp, unit: Tbsp }
  return { value: tsp, unit: BY_NAME.get('tsp') }
}

// Units that tidying may swap for another. Everything else stays as written.
const TIDY = new Set(['tsp', 'Tbsp', 'cup'])

// Re-expresses a measure in the unit a cook would use: 3 tsp becomes 1 Tbsp.
export function tidyMeasure(value, unit) {
  if (!unit || !TIDY.has(unit.name)) return { value, unit }
  return bestVolume(value * unit.size)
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
