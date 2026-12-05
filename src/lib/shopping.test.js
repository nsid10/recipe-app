// Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { consolidate, normalizeName, parseAmount } from './shopping.js'
import { allIngredients, normalizeRecipe, syncRows } from './cards.js'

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

test('a single line keeps its note, such as the metric amount', () => {
  const list = consolidate(allIngredients(load('butter-chicken')))
  const tomatoes = list.find((item) => item.key === 'crushed tomatoes')
  assert.equal(tomatoes.label, '14 oz (400 g)')
  assert.deepEqual(tomatoes.breakdown, [])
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

test('every card row refers to an ingredient that exists', () => {
  for (const name of ['chicken-massaman', 'butter-chicken', 'creamy-tomato-soup']) {
    const recipe = load(name)
    const ids = new Set(allIngredients(recipe).map((ing) => ing.id))
    for (const page of recipe.pages) {
      for (const row of page.rows) {
        for (const id of row.ingredientIds) assert.ok(ids.has(id), `${name}: ${row.id} uses missing ${id}`)
      }
    }
  }
})

test('sample card rows already match their ingredient tables', () => {
  for (const name of ['chicken-massaman', 'butter-chicken', 'creamy-tomato-soup']) {
    for (const page of load(name).pages) {
      const before = JSON.stringify(page.rows)
      assert.equal(JSON.stringify(syncRows(structuredClone(page))), before, `${name}: ${page.title}`)
    }
  }
})

test('Butter Chicken has one ingredient stack per page', () => {
  const pages = load('butter-chicken').pages
  assert.equal(pages.length, 2)
  assert.equal(pages[0].ingredients.length, 9)
  assert.equal(pages[1].ingredients.length, 14)
})

test('syncRows builds steps from prep and cook text, keeping minutes and manual rows', () => {
  const page = {
    ingredients: [
      { id: 'a', amount: '1', name: 'onion', prep: 'Slice', cook: 'Fry' },
      { id: 'b', amount: '1', name: 'garlic', prep: '', cook: ' fry ' },
      { id: 'c', amount: '1', name: 'salt', prep: '', cook: '' },
    ],
    rows: [{ id: 'hand', phase: 'cook', ingredientIds: [], label: 'Pan', action: 'Heat', minutes: 2 }],
  }
  page.rows = syncRows(page)
  const summary = (phase) =>
    page.rows.filter((r) => r.phase === phase).map((r) => [r.ingredientIds.join(), !!r.auto])
  assert.deepEqual(summary('prep'), [['a', true]])
  // The same text, ignoring case and spaces, is one step. A new first step goes ahead of manual rows.
  assert.deepEqual(summary('cook'), [['a,b', true], ['', false]])
  const fry = page.rows.find((r) => r.auto && r.phase === 'cook')
  fry.minutes = 6
  page.ingredients[1].cook = 'Fry gently'
  page.rows = syncRows(page)
  assert.equal(page.rows.find((r) => r.id === fry.id).minutes, 6) // kept by the shared ingredient
  assert.equal(page.rows.filter((r) => r.auto && r.phase === 'cook').length, 2)
  page.ingredients[0].cook = ''
  page.ingredients[1].cook = ''
  page.rows = syncRows(page)
  assert.deepEqual(page.rows.map((r) => r.id).filter((id) => id === 'hand'), ['hand'])
  assert.equal(page.rows.filter((r) => r.phase === 'cook').length, 1)
})

test('recipes saved with one ingredient list move to pages', () => {
  const old = {
    id: 'x',
    ingredients: [
      { id: 'a', amount: '1', name: 'onion', group: 'Base' },
      { id: 'b', amount: '2', name: 'rice', group: '' },
    ],
    pages: [
      { id: 'p', title: 'One', rows: [{ id: 'r1', phase: 'prep', ingredientIds: ['a'], label: '', action: 'Slice', minutes: null }] },
      { id: 'q', title: 'Two', rows: [{ id: 'r2', phase: 'cook', ingredientIds: ['b', 'a'], label: '', action: 'Boil', minutes: 5 }] },
    ],
  }
  const next = normalizeRecipe(old)
  assert.equal(next.ingredients, undefined)
  assert.deepEqual(next.pages[0].ingredients.map((i) => i.id), ['a'])
  assert.equal(next.pages[0].ingredients[0].prep, 'Slice')
  assert.deepEqual(next.pages[1].ingredients.map((i) => i.id), ['b'])
  assert.equal(next.pages[1].rows[0].auto, undefined) // uses an ingredient from another page: stays manual
  assert.equal(next.pages[1].rows[0].minutes, 5)
  assert.equal(normalizeRecipe(next), next)
})
