import { expect, test } from 'vitest'
import { doubts } from './Models.jsx'

test('a model that has become less sure is noticed, once there is enough to tell', () => {
  const card = { sure: 0.9 }
  expect(doubts(card, { count: 40, sure: 0.75 })).toBe(true)
  expect(doubts(card, { count: 40, sure: 0.85 })).toBe(false)
  expect(doubts(card, { count: 5, sure: 0.4 })).toBe(false)
  expect(doubts(card, undefined)).toBe(false)
})
