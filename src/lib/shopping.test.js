// Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { consolidate, normalizeName, parseAmount } from './shopping.js'
import { allIngredients, normalizeRecipe, syncRows, mergeWithNext, splitLast, naturalOrder, cookStepsWithoutTime } from './cards.js'

const load = (name) => JSON.parse(readFileSync(new URL(`../recipes/${name}.json`, import.meta.url), 'utf8'))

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
  assert.equal(pages[0].ingredients[2].prepJoin, true) // the marinade cells are merged into one step
})

const ing = (id, prep = '', cook = '', extra = {}) => ({ id, amount: '1', name: id, prep, cook, ...extra })

test('merged cells make one step; unmerged cells make their own', () => {
  const page = {
    ingredients: [ing('a', 'Slice', 'Fry'), ing('b', '', '', { cookJoin: true }), ing('c', '', 'Boil')],
    rows: [{ id: 'hand', phase: 'cook', ingredientIds: [], label: 'Pan', action: 'Heat', minutes: 2 }],
  }
  page.rows = syncRows(page)
  const cook = page.rows.filter((r) => r.phase === 'cook')
  assert.deepEqual(cook.map((r) => [r.ingredientIds.join(), r.action, !!r.auto]), [
    ['a,b', 'Fry', true],
    ['c', 'Boil', true],
    ['', 'Heat', false],
  ])
  assert.equal(page.rows.filter((r) => r.phase === 'prep').length, 1)
})

test('merging and splitting cells keeps minutes and removes empty steps', () => {
  const page = { ingredients: [ing('a', '', 'Fry'), ing('b', '', 'Boil'), ing('c')], rows: [] }
  page.rows = syncRows(page)
  const fry = page.rows.find((r) => r.action === 'Fry')
  fry.minutes = 6

  mergeWithNext(page.ingredients, 0, 'cook') // a absorbs b; "Fry" wins
  page.rows = syncRows(page)
  assert.deepEqual(page.rows.map((r) => r.ingredientIds.join()), ['a,b'])
  assert.equal(page.rows[0].minutes, 6)
  assert.equal(page.ingredients[1].cook, '')

  mergeWithNext(page.ingredients, 1, 'cook') // merging anywhere in a run extends it
  assert.equal(page.ingredients[2].cookJoin, true)

  splitLast(page.ingredients, 0, 'cook')
  page.rows = syncRows(page)
  assert.deepEqual(page.rows.map((r) => [r.ingredientIds.join(), r.action]), [['a,b', 'Fry'], ['c', 'Fry']])
})

test('a custom step order lasts until the ingredient table changes', () => {
  const page = { ingredients: [ing('a', 'One'), ing('b', 'Two'), ing('c', 'Three')], rows: [] }
  page.rows = syncRows(page)
  assert.deepEqual(page.rows.map((r) => r.action), ['One', 'Two', 'Three'])

  ;[page.rows[0], page.rows[2]] = [page.rows[2], page.rows[0]]
  page.customOrder = true
  page.ingredients[1].prep = 'Two!' // editing an action keeps the order
  page.rows = syncRows(page)
  assert.deepEqual(page.rows.map((r) => r.action), ['Three', 'Two!', 'One'])

  page.ingredients.push(ing('d', 'Four')) // changing the table puts the order back
  page.rows = syncRows(page, true)
  assert.deepEqual(page.rows.map((r) => r.action), ['One', 'Two!', 'Three', 'Four'])
  assert.equal(page.customOrder, false)
  assert.deepEqual(naturalOrder(page.rows, page).map((r) => r.action), ['One', 'Two!', 'Three', 'Four'])
})

test('every cook step in the samples has a time', () => {
  for (const name of ['chicken-massaman', 'butter-chicken', 'creamy-tomato-soup']) {
    assert.deepEqual(cookStepsWithoutTime(load(name)).map((r) => r.id), [], name)
  }
  // Empty is missing; 0 is a valid answer meaning "no timer"; prep never needs one.
  const rows = [{ phase: 'cook', minutes: null }, { phase: 'cook', minutes: 0 }, { phase: 'cook', minutes: 3 }, { phase: 'prep', minutes: null }]
  assert.equal(cookStepsWithoutTime({ pages: [{ rows }] }).length, 1)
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
  assert.equal(next.version, 2)
  assert.equal(normalizeRecipe(next), next)
})
