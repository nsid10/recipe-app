// Reads an ingredient amount such as "1.5 Tbsp", "1 1/2 cup", "28 oz (800g)" or "2-3 cloves" and
// scales it for a different number of servings. Text it cannot read ("a pinch", "") is left alone.
// Spoon and cup sizes are tidied: 3 tsp becomes 1 Tbsp, half a Tbsp becomes 1 1/2 tsp.

const GLYPHS = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' }
const SHOWN = { 1: '⅛', 2: '¼', 3: '⅜', 4: '½', 5: '⅝', 6: '¾', 7: '⅞' } // eighths
const THIRDS = { 1: '⅓', 2: '⅔' }

const UNITS = {
  tsp: { name: 'tsp', kind: 'spoon' },
  teaspoon: { name: 'tsp', kind: 'spoon' },
  teaspoons: { name: 'tsp', kind: 'spoon' },
  tbsp: { name: 'Tbsp', kind: 'spoon' },
  tablespoon: { name: 'Tbsp', kind: 'spoon' },
  tablespoons: { name: 'Tbsp', kind: 'spoon' },
  cup: { name: 'cup', kind: 'cup' },
  cups: { name: 'cup', kind: 'cup' },
  oz: { name: 'oz', kind: 'weight' },
  ounce: { name: 'oz', kind: 'weight' },
  ounces: { name: 'oz', kind: 'weight' },
  lb: { name: 'lb', kind: 'weight' },
  lbs: { name: 'lb', kind: 'weight' },
  pound: { name: 'pound', kind: 'weight' },
  pounds: { name: 'pound', kind: 'weight' },
  g: { name: 'g', kind: 'metric' },
  kg: { name: 'kg', kind: 'metric' },
  ml: { name: 'ml', kind: 'metric' },
  l: { name: 'l', kind: 'metric' },
}

const NUMBER = String.raw`\d+\s+\d+\/\d+|\d+\/\d+|\d*\.\d+|\d+`
const LEADING = new RegExp(String.raw`^\s*(${NUMBER})(?:\s*(?:-|–|to)\s*(${NUMBER}))?\s*([A-Za-z]+)?(.*)$`, 'i')
const BRACKETED = new RegExp(String.raw`\((\s*)(${NUMBER})(\s*)(g|kg|ml|l|oz|lb|lbs|cups?)\b`, 'gi')

function toNumber(text) {
  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  const fraction = text.match(/^(\d+)\/(\d+)$/)
  if (fraction) return Number(fraction[1]) / Number(fraction[2])
  return Number(text)
}

// 1.5 -> "1 ½", 0.333 -> "⅓", 2.45 -> "2.45". Whole numbers stay plain.
export function formatQuantity(value) {
  const whole = Math.floor(value + 1e-9)
  const rest = value - whole
  let glyph = ''
  let carry = 0
  if (rest > 0.02) {
    const eighths = Math.round(rest * 8)
    const thirds = Math.round(rest * 3)
    if (Math.abs(rest - thirds / 3) < 0.02 && thirds % 3 !== 0) glyph = THIRDS[thirds]
    else if (Math.abs(rest - eighths / 8) < 0.02) {
      if (eighths === 8) carry = 1
      else glyph = SHOWN[eighths]
    } else {
      return String(Math.round(value * 100) / 100)
    }
  } else if (rest > 0.98) {
    carry = 1
  }
  const base = whole + carry
  if (!glyph) return String(base)
  return base ? `${base} ${glyph}` : glyph
}

// Moves between tsp, Tbsp and cup so the number stays easy to measure.
function tidy(value, unit) {
  if (unit.name === 'tsp' && value >= 3 - 1e-9) return { value: value / 3, unit: UNITS.tbsp }
  if (unit.name === 'Tbsp' && value < 1 - 1e-9) return { value: value * 3, unit: UNITS.tsp }
  if (unit.name === 'Tbsp' && value >= 4 && Math.abs((value / 4) % 1) < 1e-9) return { value: value / 16, unit: UNITS.cup }
  if (unit.name === 'cup' && value < 0.25 - 1e-9) return { value: value * 16, unit: UNITS.tbsp }
  return { value, unit }
}

function formatFor(value, unit) {
  if (unit?.kind === 'metric') return String(Math.round(value))
  return formatQuantity(value)
}

export function scaleAmount(amount, factor) {
  const text = (amount ?? '').trim()
  if (!text || factor === 1) return text
  let source = text
  for (const [glyph, plain] of Object.entries(GLYPHS)) source = source.replace(new RegExp(`(\\d)${glyph}`, 'g'), `$1 ${plain}`).replace(glyph, plain)

  const match = source.match(LEADING)
  if (!match) return text
  const [, first, second, word = '', tail] = match
  let unit = UNITS[word.toLowerCase()]
  // A word that is not a unit ("large") belongs to the description, not the measure.
  const description = unit ? tail : `${word}${tail}`
  const low = toNumber(first) * factor
  const high = second ? toNumber(second) * factor : null

  let shown
  if (high === null) {
    const tidied = unit ? tidy(low, unit) : { value: low, unit }
    unit = tidied.unit
    shown = formatFor(tidied.value, unit)
  } else {
    shown = `${formatFor(low, unit)}–${formatFor(high, unit)}`
  }

  const rest = description.replace(BRACKETED, (_, before, number, gap, bracketUnit) => {
    const scaled = toNumber(number) * factor
    return `(${before}${formatFor(scaled, UNITS[bracketUnit.toLowerCase()])}${gap}${bracketUnit}`
  })
  const needsSpace = rest && !/^[\s,;.)]/.test(rest)
  return `${shown}${unit ? ` ${unit.name}` : ''}${needsSpace ? ' ' : ''}${rest}`.replace(/\s+$/, '').replace(/ ,/g, ',')
}

export function scaleServings(servings, factor) {
  return formatQuantity(Number(servings) * factor)
}

// "Add **cooked** chicken" -> [{ text: 'Add ', bold: false }, { text: 'cooked', bold: true }, ...]
export function boldSegments(text) {
  return String(text ?? '')
    .split(/\*\*(.+?)\*\*/g)
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((part) => part.text)
}
