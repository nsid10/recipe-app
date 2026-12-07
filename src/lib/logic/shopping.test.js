// Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { consolidate, normalizeName, parseAmount } from './shopping.js'
import { allIngredients } from './cards.js'

const load = (name) => JSON.parse(readFileSync(new URL(`../../recipes/${name}.json`, import.meta.url), 'utf8'))

test('parseAmount reads quantity, unit and a trailing note', () => {
  assert.deepEqual(parseAmount('1.5 Tbsp'), { qty: 1.5, unit: 'Tbsp', extra: '' })
  assert.deepEqual(parseAmount('28 oz (800g)'), { qty: 28, unit: 'oz', extra: '(800g)' })
  assert.deepEqual(parseAmount('1'), { qty: 1, unit: '', extra: '' })
  assert.deepEqual(parseAmount('1 pound'), { qty: 1, unit: 'lbs', extra: '' })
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
  const list = consolidate(allIngredients(load('butter-chicken')))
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

test('a single line keeps a plain note, such as a size word', () => {
  const list = consolidate([{ id: 'a', amount: '2 large', name: 'onions' }])
  assert.equal(list[0].label, '2 large')
  assert.deepEqual(list[0].breakdown, [])
})

test('amounts in different units of one kind are added together', () => {
  const list = consolidate([
    { id: 'a', amount: '1 Tbsp', name: 'sugar' },
    { id: 'b', amount: '1 tsp', name: 'sugar' },
    { id: 'c', amount: '1 cup', name: 'milk' },
    { id: 'd', amount: '8 Tbsp', name: 'milk' },
  ])
  assert.equal(list.find((i) => i.key === 'sugar').label, '4 tsp')
  assert.equal(list.find((i) => i.key === 'milk').label, '1.5 cup')
})

test('Chicken Massaman has nothing to combine', () => {
  const recipe = load('chicken-massaman')
  assert.equal(consolidate(allIngredients(recipe)).length, allIngredients(recipe).length)
})

test('an ingredient with no amount stays on the list', () => {
  const list = consolidate(allIngredients(load('creamy-tomato-soup')))
  const croutons = list.find((item) => item.key === 'croutons')
  assert.equal(croutons.label, '')
})
