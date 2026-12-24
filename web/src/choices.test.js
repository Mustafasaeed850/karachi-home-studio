import { describe, expect, test } from 'vitest'
import { START, THEMES } from './choices.js'
import { COMMERCIAL, EXTRAS, countOf, withCount } from './extras.js'
import { rupees, span } from './format.js'
import { HOUSES, houseOf, withHouse } from './houses.js'
import { put, valuesOf, withTheme } from './menu.js'

const shops = { ...START, use: 'commercial' }
const rooms = [{ floor: 0, name: 'Bedroom 1', style: 'bedroom' }, { floor: 1, name: 'Bedroom 2', style: 'bedroom' }, { floor: 0, name: 'Kitchen', style: 'kitchen' }]
const [first, second, kitchen] = rooms.map((r) => ({ kind: r.style, key: `${r.floor} ${r.name}` }))

test.each([...Object.keys(HOUSES.house).map((id) => [id, START]), ...Object.keys(HOUSES.commercial).map((id) => [id, shops])])('the ready-made design %s is recognised once it is picked', (id, spec) => {
  const next = withHouse(spec, id)
  expect(houseOf(next)).toBe(id)
  expect(next.plot).toEqual(spec.plot)
  expect(next.bedrooms).toBe(spec.bedrooms)
})

test('no two ready-made designs are the same', () => {
  for (const designs of Object.values(HOUSES)) {
    const looks = Object.values(designs).map(([, changes]) => JSON.stringify(changes))
    expect(new Set(looks).size).toBe(looks.length)
  }
})

describe('changing a room', () => {
  test('one room leaves the others alone', () => {
    const next = put(START, { wall: '#123456' }, first, false, rooms)
    expect(valuesOf(next, first).wall).toBe('#123456')
    expect(valuesOf(next, second).wall).toBe(valuesOf(START, second).wall)
  })
  test('all rooms of a kind follow, also those with their own choice', () => {
    const own = put(START, { wall: '#123456', floor: 'carpet' }, first, false, rooms)
    const next = put(own, { wall: '#ABCDEF' }, second, true, rooms)
    expect(valuesOf(next, first)).toMatchObject({ wall: '#ABCDEF', floor: 'carpet' })
    expect(valuesOf(next, second).wall).toBe('#ABCDEF')
    expect(valuesOf(next, kitchen).wall).toBe(valuesOf(START, kitchen).wall)
  })
  test('a theme for the whole house replaces every room', () => {
    const next = withTheme(put(START, { wall: '#123456' }, first, false, rooms), 'royal', first, 'house', rooms)
    expect(next.interior).toBe(THEMES.royal[1])
    expect(next.rooms).toEqual({})
  })
  test('an architecture style brings its front door', () => {
    const next = put(START, { architecture: 'heritage' })
    expect(next.fittings.main_door).not.toBe(START.fittings.main_door)
    expect(next.fittings.stairs).toBe(START.fittings.stairs)
  })
})

test.each([...Object.keys(EXTRAS).map((id) => [id, START]), ...COMMERCIAL.map((id) => [id, shops])])('adding and removing: %s', (id, spec) => {
  const none = { ...spec, ...withCount(spec, id, EXTRAS[id].count ? 1 : 0) }
  const one = { ...none, ...withCount(none, id, countOf(none, id) + 1) }
  expect(countOf(one, id)).toBe(countOf(none, id) + 1)
  expect({ ...one, ...withCount(one, id, countOf(none, id)) }).toEqual(none)
})

test('money reads the way people say it', () => {
  expect(rupees(9_072_000)).toBe('Rs 91 lakh')
  expect(rupees(9_990_000)).toBe('Rs 1.00 crore')
  expect(rupees(380_000)).toBe('Rs 3.8 lakh')
  expect(span([9_400_000, 11_200_000])).toBe('Rs 94 lakh to 1.12 crore')
})
