import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scaleAmount, scaleServings, formatQuantity, boldSegments } from './amounts.js'

test('formatQuantity writes tidy fractions', () => {
  assert.equal(formatQuantity(0.5), '½')
  assert.equal(formatQuantity(1.5), '1 ½')
  assert.equal(formatQuantity(2.25), '2 ¼')
  assert.equal(formatQuantity(1 / 3), '⅓')
  assert.equal(formatQuantity(3), '3')
  assert.equal(formatQuantity(0.75), '¾')
  assert.equal(formatQuantity(2.45), '2.45')
})

test('amounts scale up and down', () => {
  assert.equal(scaleAmount('28 oz (800g)', 0.5), '14 oz (400g)')
  assert.equal(scaleAmount('14 oz (400 g)', 2), '28 oz (800 g)')
  assert.equal(scaleAmount('0.5 cup', 3), '1.5 cup')
  assert.equal(scaleAmount('1', 0.5), '½')
  assert.equal(scaleAmount('1 large', 3), '3 large')
  assert.equal(scaleAmount('2-3 cloves', 2), '4–6 cloves')
  assert.equal(scaleAmount('1 1/2 cups', 2), '3 cup')
  assert.equal(scaleAmount('½ tsp', 2), '1 tsp')
})

test('spoon sizes are tidied', () => {
  assert.equal(scaleAmount('1.5 tsp', 2), '1 Tbsp')
  assert.equal(scaleAmount('1 Tbsp', 0.5), '1.5 tsp')
  assert.equal(scaleAmount('1.5 Tbsp', 2), '3 Tbsp')
  assert.equal(scaleAmount('2 Tbsp', 2), '4 Tbsp')
  assert.equal(scaleAmount('1.25 tsp', 0.5), '0.63 tsp')
  assert.equal(scaleAmount('1 tsp', 3), '1 Tbsp')
})

test('3 tsp and 6 tsp become Tbsp, and anything from 6 tsp up goes to the nearest 0.5 Tbsp', () => {
  assert.equal(scaleAmount('3 tsp', 1), '1 Tbsp')
  assert.equal(scaleAmount('6 tsp', 1), '2 Tbsp')
  assert.equal(scaleAmount('7 tsp', 1), '2.5 Tbsp')
  assert.equal(scaleAmount('4 tsp', 1), '4 tsp')
  assert.equal(scaleAmount('4.5 tsp', 1), '1.5 Tbsp')
})

test('over 4 Tbsp goes to the nearest third, half or quarter cup when within 0.5 Tbsp', () => {
  assert.equal(scaleAmount('4 Tbsp', 1), '4 Tbsp')
  assert.equal(scaleAmount('4.5 Tbsp', 1), '0.25 cup')
  assert.equal(scaleAmount('5 Tbsp', 1), '0.33 cup')
  assert.equal(scaleAmount('7.5 Tbsp', 1), '0.5 cup')
  assert.equal(scaleAmount('6 Tbsp', 1), '6 Tbsp') // 0.67 Tbsp from the nearest cup size: too far
  assert.equal(scaleAmount('10.5 Tbsp', 1), '0.67 cup')
})

test('over 8 Tbsp is always cups', () => {
  assert.equal(scaleAmount('9 Tbsp', 1), '0.56 cup')
  assert.equal(scaleAmount('12 Tbsp', 1), '0.75 cup')
  assert.equal(scaleAmount('16 Tbsp', 1), '1 cup')
  assert.equal(scaleAmount('20 Tbsp', 1), '1.25 cup')
  assert.equal(scaleAmount('3 Tbsp', 3), '0.56 cup')
})

test('typed in one unit, shown in the natural one, even at 1x', () => {
  assert.equal(scaleAmount('1 cup', 1), '1 cup')
  assert.equal(scaleAmount('1/2 cup', 1), '0.5 cup')
  assert.equal(scaleAmount('1.5 large', 1), '1.5 large')
})

test('unreadable amounts and a factor of 1 are left alone', () => {
  assert.equal(scaleAmount('a pinch', 2), 'a pinch')
  assert.equal(scaleAmount('', 2), '')
  assert.equal(scaleAmount('1.5 Tbsp', 1), '1.5 Tbsp')
})

test('servings scale', () => {
  assert.equal(scaleServings(6, 0.5), '3')
  assert.equal(scaleServings(5, 0.5), '2 ½')
  assert.equal(scaleServings(6, 3), '18')
})

test('bold markers become segments', () => {
  assert.deepEqual(boldSegments('Add **cooked** chicken'), [
    { text: 'Add ', bold: false },
    { text: 'cooked', bold: true },
    { text: ' chicken', bold: false },
  ])
  assert.deepEqual(boldSegments('plain'), [{ text: 'plain', bold: false }])
})
