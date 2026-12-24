import { expect, test } from 'vitest'
import designs from './designs.json'
import { movedBy, wallsOf } from './MiniPlan.jsx'

const floors = designs.flatMap(({ layout }) => layout.floors.map((_, i) => layout.rooms.filter((r) => r.floor === i)))

test('a wall you can drag lies exactly between its two rooms or rows', () => {
  let found = 0
  for (const rooms of floors) {
    for (const { side, x, z, a, b, long } of wallsOf(rooms)) {
      found += 1
      expect(long).toBeGreaterThan(1)
      const behind = rooms.some((r) => Math.abs((side ? r.x : r.z) - (side ? x : z)) < 0.06)
      const before = rooms.some((r) => Math.abs((side ? r.x + r.width : r.z + r.depth) - (side ? x : z)) < 0.06)
      expect([behind, before, a.key === b.key]).toEqual([true, true, false])
    }
  }
  expect(found).toBeGreaterThan(100)
})

test('no room is smaller than the smallest it can be', () => {
  for (const { layout } of designs) for (const { name, width, depth, least } of layout.rooms) expect([name, width > least[0] - 0.01, depth > least[1] - 0.01]).toEqual([name, true, true])
})

test('moving a wall gives one room what the other loses, in half feet, and leaves both a usable size', () => {
  const wall = { side: true, a: { key: '0 Study', size: 12, least: 9.5 }, b: { key: '0 Bathroom 1', size: 7.25, least: 5 } }
  expect(movedBy(wall, 1.3)).toEqual({ rooms: { '0 Study': 13.5, '0 Bathroom 1': 5.75 } })
  expect(movedBy(wall, 9)).toEqual({ rooms: { '0 Study': 14.25, '0 Bathroom 1': 5 } })
  expect(movedBy(wall, -20)).toEqual({ rooms: { '0 Study': 9.5, '0 Bathroom 1': 9.75 } })
  expect(movedBy(wall, 0.1)).toBe(0)
  const across = { side: false, a: { key: 'lounge', size: 14, least: 10.3 }, b: { key: 'middle', size: 12, least: 9.5 } }
  expect(movedBy(across, -2)).toEqual({ rows: { lounge: 12, middle: 14 } })
  expect(movedBy({ ...across, b: { key: 'middle', size: 9, least: 9.5 } }, 2)).toBe(0)
})
