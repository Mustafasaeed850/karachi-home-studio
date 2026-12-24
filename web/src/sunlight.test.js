import { expect, test } from 'vitest'
import { lightAt, sunAt, sunnySides } from './sunlight.js'

const high = (hour, season, facing = 'south') => (Math.asin(sunAt({ hour, season }, facing).y) * 180) / Math.PI
const crossing = (season, from, to) => { let [a, b] = [from, to]; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (high(m, season) * high(a, season) > 0) a = m; else b = m } return a }

test('the sun follows its real path over Karachi', () => {
  expect(high(12.53, 'june')).toBeCloseTo(88.5, 0) // almost straight above
  expect(high(12.53, 'december')).toBeCloseTo(41.7, 0)
  expect(crossing('june', 4, 8)).toBeCloseTo(5.8, 0)
  expect(crossing('june', 17, 21)).toBeCloseTo(19.3, 0)
  expect(crossing('december', 5, 9)).toBeCloseTo(7.2, 0)
  expect(crossing('december', 16, 19)).toBeCloseTo(17.8, 0)
})

test('it shines on the side of the house that looks at it', () => {
  const winter = (hour, facing) => sunnySides(sunAt({ hour, season: 'december' }, facing))
  expect(winter(12.53, 'south')).toEqual(['front'])
  expect(winter(12.53, 'north')).toEqual(['back'])
  expect(winter(12.53, 'east')).toEqual(['left']) // someone in the street looks west, with the south on their left
  expect(winter(12.53, 'west')).toEqual(['right'])
  expect(winter(17, 'west')).toEqual(['front', 'right'])
  expect(winter(8, 'south')).toEqual(['front', 'right'])
  expect(winter(20, 'south')).toEqual([])
})

test('lamps go on when the sun goes down', () => {
  const at = (hour) => lightAt(sunAt({ hour, season: 'december' }, 'south'))
  expect(at(12).lamps).toBe(0)
  expect(at(21).lamps).toBe(1)
  expect(at(21).strength).toBeLessThan(1)
  expect(at(12).strength).toBeGreaterThan(3)
  for (let hour = 5; hour < 23; hour += 0.1) expect(at(hour).from.y).toBeGreaterThan(0)
  let before = at(5) // nothing jumps on the way
  for (let hour = 5.02; hour < 23; hour += 0.02) { const now = at(hour); expect(Math.abs(now.strength - before.strength)).toBeLessThan(0.12); before = now }
})
