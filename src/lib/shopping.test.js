// Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { consolidate, normalizeName, parseAmount } from './shopping.js'

const load = (name) => JSON.parse(readFileSync(new URL(`../recipes/${name}.json`, import.meta.url), 'utf8'))

test('parseAmount reads quantity, unit and a trailing note', () => {
  assert.deepEqual(parseAmount('1.5 Tbsp'), { qty: 1.5, unit: 'Tbsp', extra: '' })
  assert.deepEqual(parseAmount('28 oz (800g)'), { qty: 28, unit: 'oz', extra: '(800g)' })
  assert.deepEqual(parseAmount('1'), { qty: 1, unit: '', extra: '' })
  assert.deepEqual(parseAmount('1 pound'), { qty: 1, unit: 'pound', extra: '' })
  assert.equal(parseAmount('').qty, null)
})

test('normalizeName ignores word order and preparation words', () => {
  assert.equal(normalizeName('minced garlic'), 'garlic')
  assert.equal(normalizeName('garlic, minced'), 'garlic')
  assert.equal(normalizeName('ginger, minced or finely grated'), 'ginger')
  assert.equal(normalizeName('large onion, sliced or chopped'), 'onion')
  assert.equal(normalizeName('ground cumin'), 'cumin')
})

test('Butter Chicken combines ingredients used in the marinade and the sauce', () => {
  const list = consolidate(load('butter-chicken').ingredients)
  const byKey = Object.fromEntries(list.map((item) => [item.key, item]))

  assert.equal(list.length, 17)
  assert.equal(byKey.garlic.label, '3 Tbsp')
  assert.equal(byKey.ginger.label, '2 Tbsp')
  assert.equal(byKey['garam masala'].label, '3.5 tsp')
  assert.equal(byKey.cumin.label, '2.5 tsp')
  assert.equal(byKey['red chili powder'].label, '2 tsp')
  assert.equal(byKey.salt.label, '2.25 tsp')
  assert.deepEqual(byKey.garlic.breakdown, ['1.5 Tbsp', '1.5 Tbsp'])
})

test('a single line keeps its note, such as the metric amount', () => {
  const list = consolidate(load('butter-chicken').ingredients)
  const tomatoes = list.find((item) => item.key === 'crushed tomatoes')
  assert.equal(tomatoes.label, '14 oz (400 g)')
  assert.deepEqual(tomatoes.breakdown, [])
})

test('Chicken Massaman has nothing to combine', () => {
  const recipe = load('chicken-massaman')
  assert.equal(consolidate(recipe.ingredients).length, recipe.ingredients.length)
})

test('an ingredient with no amount stays on the list', () => {
  const list = consolidate(load('creamy-tomato-soup').ingredients)
  const croutons = list.find((item) => item.key === 'croutons')
  assert.equal(croutons.label, '')
})

test('every card row refers to an ingredient that exists', () => {
  for (const name of ['chicken-massaman', 'butter-chicken', 'creamy-tomato-soup']) {
    const recipe = load(name)
    const ids = new Set(recipe.ingredients.map((ing) => ing.id))
    for (const page of recipe.pages) {
      for (const row of page.rows) {
        for (const id of row.ingredientIds) assert.ok(ids.has(id), `${name}: ${row.id} uses missing ${id}`)
      }
    }
  }
})
