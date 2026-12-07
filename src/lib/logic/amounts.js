// Reads an ingredient amount such as "1.5 Tbsp", "1 1/2 cup", "28 oz (800g)" or "2-3 cloves" and
// scales it for a different number of servings. Text it cannot read ("a pinch", "") is left alone.
// Spoon and cup sizes are tidied: 3 tsp becomes 1 Tbsp, half a Tbsp becomes 1 1/2 tsp.

import { findUnit, plainFractions, tidyMeasure, toNumber, LEADING } from './units.js'

const SHOWN = { 1: '⅛', 2: '¼', 3: '⅜', 4: '½', 5: '⅝', 6: '¾', 7: '⅞' } // eighths
const THIRDS = { 1: '⅓', 2: '⅔' }

const BRACKETED = new RegExp(String.raw`\((\s*)(\d+(?:\.\d+)?)(\s*)(g|kg|ml|l|oz|lb|lbs|cups?)\b`, 'gi')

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

// Measures are always decimal (0.25 cup, 1.5 Tbsp, 0.33 cup); plain counts keep fractions (1 ½ onions).
export function formatDecimal(value) {
  return String(Math.round(value * 100) / 100)
}

function formatFor(value, unit) {
  if (unit?.kind === 'metric') return String(Math.round(value))
  return unit ? formatDecimal(value) : formatQuantity(value)
}

// Scales an amount and shows it the way a cook measures it. At a factor of 1 it still tidies the unit,
// so "3 tsp" shows as "1 Tbsp".
export function scaleAmount(amount, factor) {
  const text = (amount ?? '').trim()
  if (!text) return text
  const match = plainFractions(text).match(LEADING)
  if (!match) return text
  const [, first, second, word = '', tail] = match
  let unit = word ? findUnit(word) : null
  // Counts such as "1.5 large" are left as typed at 1x.
  if (!unit && factor === 1) return text
  // A word that is not a unit ("large") belongs to the description, not the measure.
  const description = unit ? tail : `${word}${tail}`
  const low = toNumber(first) * factor
  const high = second ? toNumber(second) * factor : null

  let shown
  if (high === null) {
    const tidied = tidyMeasure(low, unit)
    unit = tidied.unit
    shown = formatFor(tidied.value, unit)
  } else {
    shown = `${formatFor(low, unit)}–${formatFor(high, unit)}`
  }

  const rest = description.replace(BRACKETED, (_, before, number, gap, bracketUnit) => {
    const scaled = toNumber(number) * factor
    return `(${before}${formatFor(scaled, findUnit(bracketUnit))}${gap}${bracketUnit}`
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
