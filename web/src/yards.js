// Everything around the building: yards, drive, gates, boundary walls, washing area, geyser and roof terrace.
import * as THREE from 'three'
import { plant } from './furniture.js'
import { sofa } from './seating.js'
import { YARDS, fill, gardenLight, grass, lounger, patio } from './garden.js'
import { CANOPIES, boundary, gate, pillar } from './gates.js'
import { against, ball, box, covers, cylinder, finder, gridLines, outline, placed, tagged } from './parts.js'
import { onTop } from './roofs.js'
import { gasGeyser, laundry, solarGeyser } from './washing.js'

const rect = (r) => ({ x0: r.x, x1: r.x + r.width, z0: r.z, z1: r.z + r.depth })
const list = ({ x0, x1, z0, z1 }, by = 0) => [x0 - by, x1 + by, z0 - by, z1 + by]
const FRONT_WALL = 4.6

// The parts of an area outside all the blocks, as rectangles
function leftover({ x0, x1, z0, z1 }, blocks) {
  const lines = (from, to, k) => [...new Set([from, to, ...blocks.flatMap((b) => [b[k], b[k + 1]]).filter((v) => v > from && v < to)])].sort((a, b) => a - b)
  const [xs, zs] = [lines(x0, x1, 0), lines(z0, z1, 2)]
  const found = []
  for (let j = 0; j < zs.length - 1; j++) {
    let start = null
    for (let i = 0; i < xs.length; i++) {
      const [x, z] = [(xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2]
      const open = i < xs.length - 1 && !blocks.some((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3])
      if (open) start ??= xs[i]
      else if (start !== null) {
        if (xs[i] - start > 0.3 && zs[j + 1] - zs[j] > 0.3) found.push([start, zs[j], xs[i], zs[j + 1]])
        start = null
      }
    }
  }
  return found
}

// Ground outside the building: pieces that belong together, with what grows and stands on them
function yard(m, floor, pieces, style, paths, taken, back) {
  const items = []
  const kind = YARDS[style].ground
  for (const p of pieces) {
    items.push(box(m[kind], p.x0, -0.05, p.z0, p.x1 - p.x0, 0.12, p.z1 - p.z0))
    if (kind === 'lawn') items.push(...leftover(p, [...paths, ...taken]).map((r) => grass(m, ...r)))
  }
  for (const [x0, x1, z0, z1] of paths) if (z1 - z0 > 0.3) items.push(box(style === 'none' ? m.concrete : m.paving, x0, 0, z0, x1 - x0, 0.14, z1 - z0 - 0.02))
  const all = { x0: Math.min(...pieces.map((p) => p.x0)), x1: Math.max(...pieces.map((p) => p.x1)), z0: Math.min(...pieces.map((p) => p.z0)), z1: Math.max(...pieces.map((p) => p.z1)) }
  const space = finder(all.x0 + 0.15, all.x1 - 0.15, all.z0 + 0.15, all.z1 - 0.15)
  space.keep(...paths, ...taken)
  // The building takes up the rest
  const [xs, zs] = gridLines([floor])
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    if (covers(floor, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) space.keep([xs[i] - 0.5, xs[i + 1] + 0.5, zs[j] - 0.5, zs[j + 1] + 0.5])
  }
  items.push(...fill(m, all, style, space, back, {}))
  if (all.z1 - all.z0 > 4 && kind !== 'concrete') {
    for (const [a, b, from, to] of paths) for (let z = Math.max(from, all.z0) + 1.2; z < to - 2; z += 5) for (const x of [a - 0.35, b + 0.35]) if (space.free([x - 0.1, x + 0.1, z - 0.1, z + 0.1])) items.push(...gardenLight(m, x, z))
  }
  return items
}

// Room to step out of the doors on the ground floor
const doorsteps = (layout) => layout.openings.filter((o) => o.floor === 0 && o.v < 1).map(({ face, at, u, width: w }) => ({
  front: [u - 0.4, u + w + 0.4, at - 3.4, at], rear: [u - 0.4, u + w + 0.4, at, at + 3.4], left: [at - 3.4, at, u - 0.4, u + w + 0.4], right: [at, at + 3.4, u - 0.4, u + w + 0.4],
}[face]))

export function buildYards(layout, spec, m) {
  const group = new THREE.Group()
  const { width, depth } = layout.plot
  const floor = layout.floors[0]
  const cuts = Object.groupBy(floor.cuts, (c) => c.row)
  const steps = doorsteps(layout)
  const frontEnd = Math.max(floor.z, ...(cuts.front ?? []).map((c) => c.z + c.depth))
  const { front, back } = layout.yards ?? { front: { depth: floor.z, style: 'paved' }, back: { z: floor.z + floor.depth, depth: depth - floor.z - floor.depth, style: 'none' } }
  const house = Boolean(layout.yards)
  const walled = house && front.depth >= 3 && front.style !== 'none'

  // Paths from the street to the front door and the cars
  const door = layout.openings.find((o) => o.kind === 'door')
  const doorX = door.u + door.width / 2
  const cars = layout.openings.filter((o) => ['gate', 'garage_door'].includes(o.kind)).map((o) => [o.u, o.u + o.width, 0, o.at])
  if (layout.carport && !cars.length) cars.push([layout.carport.x, layout.carport.x + layout.carport.width, 0, layout.carport.z + layout.carport.depth])
  const paths = [[doorX - 1.8, doorX + 1.8, 0, door.at], ...cars]

  // Lid of the water tank under the ground, with its pump
  const taken = [...steps]
  let lid = null
  if (layout.water) {
    const spots = [[width * 0.28, back.z + 1.2, back.depth > 4], [Math.max(doorX - 4.4, 0.8), front.depth / 2 - 0.9, front.depth >= 3]]
    lid = spots.find(([, , fits]) => fits)
    if (lid) taken.push([lid[0] - 0.3, lid[0] + 3.6, lid[1] - 0.3, lid[1] + 2.3])
  }
  if (layout.washing) taken.push(list(rect(layout.washing), 0.5))
  if (layout.geyser?.place === 'wall') taken.push([layout.geyser.x - 2, layout.geyser.x + 2, layout.geyser.z - 2, layout.geyser.z + 2.6])
  if (layout.carport) taken.push([layout.carport.x - 0.4, layout.carport.x + layout.carport.width + 0.4, layout.carport.z - 0.5, layout.carport.z + layout.carport.depth])

  const ground = []
  const edge = walled ? 0.5 : 0
  const frontPieces = [...(front.depth > 0.5 ? [{ x0: edge, x1: width - edge, z0: edge * 0.8, z1: front.depth }] : []), ...(cuts.front ?? []).map(rect)]
  // The entrance needs its own space
  if (frontPieces.length) ground.push(tagged(house ? 'front_yard' : 'shape', yard(m, floor, frontPieces, front.style, paths, [...taken, [doorX - 4.9, doorX + 4.9, door.at - 6, door.at]], false)))
  else ground.push(...paths.filter(([, , , end]) => end > 0.3).map(([x0, x1, , z1]) => box(m.paving, x0, 0, 0, x1 - x0, 0.14, z1 - 0.02)))
  const backPieces = [...(back.depth > 1 ? [{ x0: 0.5, x1: width - 0.5, z0: back.z, z1: depth - 0.5 }] : []), ...(cuts.rear ?? []).map(rect)]
  if (backPieces.length) ground.push(tagged(house ? 'back_yard' : 'shape', yard(m, floor, backPieces, back.style, [], taken, true)))
  for (const c of cuts.middle ?? []) ground.push(tagged('shape', yard(m, floor, [rect(c)], 'court', [], taken, true)))
  const sides = [['left', layout.plot.left, 0], ['right', layout.plot.right, width]]
  for (const [, open, line] of sides) if (open > 0.6) ground.push(box(m.paving, line ? width - open : 0.5, -0.04, front.depth, open - 0.5, 0.12, back.z - front.depth))
  if (lid) ground.push(box(m.metal, lid[0], 0.05, lid[1], 2, 0.14, 2), box(m.dark, lid[0] + 0.7, 0.18, lid[1] + 0.9, 0.6, 0.06, 0.12), box(m.concrete, lid[0] + 2.3, 0, lid[1] + 0.3, 1, 0.3, 1.3), box(m.tank, lid[0] + 2.5, 0.3, lid[1] + 0.4, 0.6, 0.65, 0.9, 0.2), cylinder(m.metal, lid[0] + 2.8, 0.4, lid[1] + 1.4, 0.2, 0.4))

  // Walls along the street, with gaps for the gates
  const kind = spec.boundary
  const walls = []
  if (walled) {
    const gates = paths.map(([a, b]) => [Math.max(a, 0.6), Math.min(b, width - 0.6)]).sort((a, b) => a[0] - b[0])
    let x = 0
    for (const [from, to] of [...gates, [width, width]]) {
      if (from - x > 0.4) walls.push(placed(boundary(m, kind, from - x, FRONT_WALL), x, 0))
      x = Math.max(x, to)
    }
    group.add(tagged('gate', gates.flatMap(([from, to]) => gate(m, spec.gate, from + 0.35, to - 0.35))))
    // Two gates side by side share a pillar
    const ends = gates.flat().sort((a, b) => a - b)
    for (let i = 0; i < ends.length; i++) {
      if (ends[i + 1] - ends[i] < 1.2) walls.push(...pillar(m, kind, (ends[i] + ends[++i]) / 2))
      else walls.push(...pillar(m, kind, ends[i]))
    }
  }
  // Walls along the neighbours, wherever the building doesn't stand on the line itself
  for (const [face, , line] of sides) {
    const built = outline(floor).filter((run) => run.face === face && Math.abs(run.at - line) < 0.4).map((run) => [run.from, run.to]).sort((a, b) => a[0] - b[0])
    let z = walled ? 0.5 : frontEnd
    for (const [from, to] of [...built, [depth, depth]]) {
      const turn = frontEnd > z && frontEnd < from ? [[z, frontEnd], [frontEnd, from]] : [[z, from]]
      for (const [a, b] of turn) if (b - a > 0.4) walls.push(placed(boundary(m, kind, b - a, ...(b <= frontEnd ? [FRONT_WALL] : [6, true])), line || 0.5, a, Math.PI / 2))
      z = Math.max(z, to)
    }
  }
  if (back.depth > 1) walls.push(placed(boundary(m, kind, width, 6, true), 0, depth - 0.5))
  else for (const c of cuts.rear ?? []) walls.push(placed(boundary(m, kind, c.width, 6, true), c.x, depth - 0.5))
  group.add(...ground, tagged('boundary', walls))

  if (layout.carport) {
    const { x, z, width: w, depth: d } = layout.carport
    const over = layout.balconies.filter((b) => b.floor === 1 && b.x < x + w && b.x + b.width > x && b.z < z + d)
    const free = Math.min(...over.map((b) => b.y - 0.8), 20)
    const high = Math.min(8.8, free - 1.2)
    group.add(tagged('carport', [placed(CANOPIES[spec.carport](m, w, d, high, free - high), x, z)]))
  }
  if (layout.washing) {
    const { x, y, z, width: w, depth: d, place } = layout.washing
    const area = rect(layout.washing)
    group.add(tagged('washing', [place === 'side' ? against(area, 'right', z + d / 2, laundry(m, d, w), y) : against(area, 'rear', x + w / 2, laundry(m, w, d), y)]))
  }
  if (layout.geyser) {
    const { place, face, x, y, z } = layout.geyser
    group.add(tagged('geyser', [place === 'roof' ? placed(solarGeyser(m), x, z, 0, y) : placed(gasGeyser(m), x, z, { rear: 0, left: Math.PI / 2, right: -Math.PI / 2 }[face], y)]))
  }
  return group
}

// Seating under a pergola, sun beds and planters
export function buildTerrace(layout, spec, m) {
  const roof = layout.roof_terrace
  if (!roof) return new THREE.Group()
  const { stairs: s, cuts } = roof
  const [x0, x1, z0, z1] = [roof.x + 0.9, roof.x + roof.width - 0.9, roof.z + 0.9, roof.z + roof.depth - 0.9]
  const space = finder(x0, x1, z0, z1)
  space.keep([s.x - 1, s.x + s.width + 1.4, s.z - 3.4, s.z + s.depth + 0.5], ...cuts.map((c) => list(rect(c), 0.9)))
  if (layout.washing?.place === 'roof') space.keep(list(rect(layout.washing), 0.6))
  if (layout.geyser?.place === 'roof') space.keep([layout.geyser.x - 2.6, layout.geyser.x + 2.6, layout.geyser.z - 3.2, layout.geyser.z + 2.6])
  if (layout.solar?.spots) for (const { x, z } of layout.solar.spots) space.keep([x - 2.4, x + 2.4, z - 4.6, z + 4.6])
  const { kiosks, dome } = onTop(layout, spec)
  for (const k of kiosks) space.keep([k.x - 0.2, k.x + k.size + 0.4, k.z - 0.2, k.z + k.size + 0.6])
  if (dome) space.keep([dome.x - dome.r * 1.3, dome.x + dome.r * 1.3, dome.z - dome.r * 1.3, dome.z + dome.r * 1.3])

  const items = []
  for (const [w, d] of [[13, 10], [11, 9], [9, 8]]) {
    const spot = space.place(w, d)
    if (!spot) continue
    const { x, z } = spot
    for (const px of [x, x + w - 0.4]) for (const pz of [z, z + d - 0.4]) items.push(box(m.walnut, px, 0, pz, 0.4, 8, 0.4))
    for (const pz of [z, z + d - 0.4]) items.push(box(m.walnut, x, 8, pz, w, 0.5, 0.4))
    for (let px = x + 0.1; px < x + w - 0.2; px += 0.85) items.push(box(m.walnut, px, 8.5, z, 0.2, 0.35, d))
    items.push(box(m.deck, x, 0.02, z, w, 0.12, d), against({ z1: z + d - 0.7 }, 'rear', x + w / 2, sofa(m, w - 3), 0.14), box(m.wood, x + w / 2 - 1.8, 0.45, z + d - 6.4, 3.6, 0.9, 1.9, 0.06))
    for (let i = 0; i <= 14; i++) items.push(ball(m.lamp, x + 0.4 + (i * (w - 0.8)) / 14, 7.7 - Math.sin((i / 14) * Math.PI) * 0.6, z + 0.3, 0.09))
    break
  }
  const table = space.place(9, 9)
  if (table) items.push(placed(patio(m, 9), table.x, table.z))
  for (let i = 0; i < 2; i++) {
    const spot = space.place(2.8, 7)
    if (spot) items.push(placed(lounger(m), spot.x + 0.2, spot.z + 0.3))
  }
  const spots = Math.floor((roof.width - 2) / 3.6)
  for (let i = 0; i < spots; i++) {
    const [x, z] = [roof.x + 1.5 + i * 3.6, z1 - 0.7]
    if (space.free([x - 0.7, x + 0.7, z - 0.7, z + 0.7])) items.push(...plant(m, x, z))
  }
  const group = tagged('terrace', items)
  group.position.y = roof.y
  return group
}

// The plot itself and the ground around it
export function buildPlot(layout, m) {
  const { width, depth } = layout.plot
  return new THREE.Group().add(box(m.plot, 0, -0.4, 0, width, 0.36, depth))
}
