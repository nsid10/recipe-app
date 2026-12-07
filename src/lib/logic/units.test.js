import test from 'node:test'
import assert from 'node:assert/strict'
import { findUnit, convert, normalizeAmount, tidyMeasure, unitByName } from './units.js'

test('names and plurals find the same unit', () => {
  assert.equal(findUnit('pounds').name, 'lbs')
  assert.equal(findUnit('LB.').name, 'lbs')
  assert.equal(findUnit('tablespoons').name, 'Tbsp')
  assert.equal(findUnit('Fl. Oz').name, 'fl oz')
  assert.equal(findUnit('large'), null)
})

test('units convert within a kind only', () => {
  const u = unitByName
  assert.equal(convert(1, u('cup'), u('Tbsp')), 16)
  assert.equal(convert(1, u('Tbsp'), u('tsp')), 3)
  assert.equal(convert(1, u('gallon'), u('cup')), 16)
  assert.equal(convert(1, u('quart'), u('pint')), 2)
  assert.equal(convert(1, u('lbs'), u('oz')), 16)
  assert.equal(convert(1, u('fl oz'), u('Tbsp')), 2)
  assert.equal(convert(1, u('cup'), u('oz')), null)
  assert.equal(convert(1, u('g'), u('oz')), null)
})

test('typed amounts are corrected to the table', () => {
  assert.equal(normalizeAmount('2 pounds'), '2 lbs')
  assert.equal(normalizeAmount('1 lb'), '1 lbs')
  assert.equal(normalizeAmount('1 tablespoon'), '1 Tbsp')
  assert.equal(normalizeAmount('1½ Cups'), '1 1/2 cup')
  assert.equal(normalizeAmount('2-3 TSP'), '2-3 tsp')
  assert.equal(normalizeAmount('2 fluid ounces'), '2 fl oz')
})

test('only one unit is kept', () => {
  assert.equal(normalizeAmount('28 oz (800g)'), '28 oz')
  assert.equal(normalizeAmount('1 cup (240 ml)'), '1 cup')
  assert.equal(normalizeAmount('14 ounces / 400 g'), '14 oz')
})

test('text that is not a measure is left as typed', () => {
  assert.equal(normalizeAmount('2'), '2')
  assert.equal(normalizeAmount('2 large'), '2 large')
  assert.equal(normalizeAmount('a pinch'), 'a pinch')
  assert.equal(normalizeAmount('  '), '')
})

test('tidying picks the unit a cook would measure with', () => {
  const t = (v, name) => {
    const r = tidyMeasure(v, unitByName(name))
    return `${r.value} ${r.unit.name}`
  }
  assert.equal(t(3, 'tsp'), '1 Tbsp')
  assert.equal(t(4, 'tsp'), '4 tsp')
  assert.equal(t(4, 'Tbsp'), '4 Tbsp')
  assert.equal(t(4.5, 'Tbsp'), '0.25 cup')
  assert.equal(t(6, 'Tbsp'), '6 Tbsp')
  assert.equal(t(0.5, 'Tbsp'), '1.5 tsp')
  assert.equal(t(1, 'cup'), '1 cup')
  assert.equal(t(28, 'oz'), '28 oz')
})

test('every sample recipe already uses the table', async () => {
  const { readdirSync, readFileSync } = await import('node:fs')
  const dir = new URL('../../recipes/', import.meta.url)
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
    const recipe = JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
    for (const page of recipe.pages) {
      for (const ing of page.ingredients) assert.equal(normalizeAmount(ing.amount), ing.amount, `${file}: ${ing.amount}`)
    }
  }
})
