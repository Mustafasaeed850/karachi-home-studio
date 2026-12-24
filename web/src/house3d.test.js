// designs.json holds real replies from the Python service, covering every area, shape and choice. The README says how to refresh it.
import * as THREE from 'three'
import { expect, test } from 'vitest'
import designs from './designs.json'
import { makeMaterials } from './materials.js'
import { corners, outline } from './parts.js'
import { piecesOf } from './pieces.js'

// A stand-in for the browser's canvas: only the shapes matter here, not the pictures on them.
const pen = new Proxy({}, {
  get: (_, key) => (key === 'measureText' ? () => ({ width: 40 }) : /ImageData$/.test(key) ? () => ({ data: new Uint8ClampedArray(1 << 18) }) : () => ({ addColorStop() {} })),
  set: () => true,
})
globalThis.OffscreenCanvas = class { width = 8; height = 8; getContext = () => pen }
globalThis.document = { createElement: () => new OffscreenCanvas() }
const materials = makeMaterials()

const named = designs.map((d, i) => [`${i} ${d.spec.area} ${d.spec.use} ${d.spec.plot.area_sqyd} sq yd ${d.spec.architecture}`, d])
const areaOf = (loop) => Math.abs(loop.reduce((sum, [x, z], i) => {
  const [nx, nz] = loop[(i + 1) % loop.length]
  return sum + x * nz - nx * z
}, 0) / 2)

// The space a group takes up, in the units of the layout: Three.js z is its z, flipped.
function boundsOf(group) {
  group.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(group, true)
  return { left: box.min.x, right: box.max.x, front: -box.max.z, rear: -box.min.z, low: box.min.y, empty: box.isEmpty() }
}
function expectWithin(group, { x, z, width, depth }, by, name) {
  const { left, right, front, rear, empty } = boundsOf(group)
  if (empty) return
  expect(left, `${name}, left`).toBeGreaterThan(x - by)
  expect(right, `${name}, right`).toBeLessThan(x + width + by)
  expect(front, `${name}, front`).toBeGreaterThan(z - by)
  expect(rear, `${name}, rear`).toBeLessThan(z + depth + by)
}
// makeMaterials marks every material. A misspelt name gives a plain white one without the mark.
function expectMaterials(group, name) {
  group.traverse((o) => { if (o.isMesh) for (const used of [o.material].flat()) expect(used.clipShadows, `a material in ${name}`).toBe(true) })
}

test.each(named)('%s: the walls go around the covered area, with every window and door in one of them', (_, { layout }) => {
  let covered = 0
  layout.floors.forEach((floor, i) => {
    const [edge, ...courts] = corners(floor)
    covered += areaOf(edge) - courts.reduce((sum, court) => sum + areaOf(court), 0)
    const walls = outline(floor)
    for (const o of layout.openings.filter((o) => o.floor === i)) {
      expect(walls.filter((w) => w.face === o.face && Math.abs(w.at - o.at) < 0.01 && o.u > w.from - 0.01 && o.u + o.width < w.to + 0.01)).toHaveLength(1)
    }
  })
  expect(Math.abs(covered / layout.covered_sqft - 1)).toBeLessThan(0.001)
})

test.each(named)('%s: the building stays on its plot, and furniture in the building', (_, { layout, spec }) => {
  for (const piece of piecesOf(layout, spec, materials.outside(spec), materials.room)) {
    if (piece.name.startsWith('names') || piece.name === 'sizes') continue // only words
    const groups = piece.build()
    for (const [role, group] of Object.entries(groups)) expectMaterials(group, `${piece.name} ${role}`)
    if (['outside', 'yards'].includes(piece.name)) expectWithin(groups[piece.name], { x: 0, z: 0, ...layout.plot }, 1, piece.name) // a lantern may hang over the pavement
    const room = layout.rooms.find((r) => r.id === piece.name)
    if (!room) continue
    if (room.type !== 'porch') expectWithin(groups.things, layout.floors[room.floor], 0.05, `the furniture of ${room.name}`) // a car may stand partly in the yard
    expect(boundsOf(groups.ceiling).low, `the ceiling of ${room.name}`).toBeGreaterThan(layout.floors[room.floor].y + 6.5)
  }
})
