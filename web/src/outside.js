// The outside of the building: walls, flat roofs of the lower floors, balconies and what stands on top.
import * as THREE from 'three'
import { facade, moulding, parapet, railKind, railLook } from './facade.js'
import { FLAT, TURN, buildRoof } from './roofs.js'
import { box, corners, covers, curved, gridLines, outline, placed, railing, slab, tagged, wallShape } from './parts.js'
import { stairHole } from './stairs.js'

const SHELL = 0.35 // thickness of the outside walls

// Walls that can be seen from the street: those facing it, and the sides of an open part at the front
const seenFrom = (run) => run.face === 'front' || (run.cut?.row === 'front' && run.axis === 'z')

// Empty space in front of a wall, up to the plot line or the wall opposite. The street side may reach half a foot over the line.
function space(run, floor, plot) {
  const line = run.axis === 'x' ? plot.depth : plot.width
  const free = run.way < 0 ? run.at + (run.axis === 'x' ? 0.5 : 0) : line - run.at
  const facing = outline(floor).filter((o) => o.axis === run.axis && o.way === -run.way && (o.at - run.at) * run.way > 0.1 && o.from < run.to && o.to > run.from)
  return Math.min(free, ...facing.map((o) => Math.abs(o.at - run.at) * 0.45))
}

// Put things made for a wall facing the street (see facade.js) onto this wall
function onto(run, items, y, from = run.from, to = run.to) {
  const middle = (from + to) / 2
  return run.axis === 'x' ? placed(items, middle, run.at, TURN[run.face], y) : placed(items, run.at, middle, TURN[run.face], y)
}

function wall(m, run, floor, here) {
  // Outer corners belong to the walls that run along the street, so the others stop short of them.
  const short = run.inner.map((inner) => (run.axis === 'z' && !inner ? SHELL : 0))
  const shape = wallShape(run.from + short[0], run.to - short[1], floor.height, here)
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: SHELL, bevelEnabled: false, curveSegments: 16 }), [seenFrom(run) ? m.front : m.wall, m.trim])
  if (run.axis === 'x') mesh.position.set(0, floor.y, run.way < 0 ? -run.at - SHELL : -run.at)
  else {
    mesh.position.set(run.way < 0 ? run.at : run.at - SHELL, floor.y, 0)
    mesh.rotation.y = Math.PI / 2
  }
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.thing = 'walls'
  return mesh
}

// What facade.js needs to know about a wall. Openings are measured from its middle.
function describe(run, here, layout, i) {
  const { floors, plot } = layout
  const floor = floors[i]
  const long = run.to - run.from
  const middle = (run.from + run.to) / 2
  const way = run.face === 'rear' || run.face === 'left' ? -1 : 1 // which way "right" runs when you stand in front of it
  const holes = here.map((h) => {
    const [a, b] = [(h.start - middle) * way, (h.end - middle) * way].sort((p, q) => p - q)
    return { ...h, start: a, end: b }
  }).sort((p, q) => p.start - q.start)
  holes.forEach((h, k) => {
    h.left = h.start - (holes[k - 1]?.end ?? -long / 2)
    h.right = (holes[k + 1]?.start ?? long / 2) - h.end
  })
  // Trim wraps around outer corners as far as the wall around the corner has space.
  const around = [[run.from, 'left'], [run.to, 'right']].map(([x, face], k) => {
    if (run.axis === 'z' || run.inner[k]) return 0
    const side = outline(floor).find((o) => o.face === face && Math.abs(o.at - x) < 0.01 && (Math.abs(o.from - run.at) < 0.01 || Math.abs(o.to - run.at) < 0.01))
    return side ? Math.min(space(side, floor, plot), 3) : 0
  })
  const wall = {
    long, holes, height: floor.height, ground: i === 0, last: i === floors.length - 1, out: space(run, floor, plot), seen: seenFrom(run), front: run.face === 'front',
    ends: way < 0 ? around.reverse() : around, clear: floor.height, porch: null, rise: 0,
  }
  const door = here.find((h) => h.kind === 'door')
  if (door) {
    const over = (x0, x1, item) => item.x < x1 && item.x + item.width > x0
    const inWay = layout.balconies.filter((b) => b.floor === 1 && over(door.start - 3, door.end + 3, b) && b.z + b.depth > run.at - 6 && b.z < run.at + 0.1)
    if (inWay.length) wall.clear = Math.min(...inWay.map((b) => b.y)) - 1.1
    // A tall entrance needs a plain wall above the door on the next floor.
    const above = floors[1] && outline(floors[1]).find((o) => o.face === run.face && Math.abs(o.at - run.at) < 0.01 && o.from < door.start - 1 && o.to > door.end + 1)
    if (above && !inWay.length) wall.rise = floors[1].y + floors[1].height
    const edge = holes.find((h) => h.kind === 'door')
    wall.porch = [edge.start - 2.8, edge.end + 2.8]
  }
  return wall
}

// ---- flat roofs over the lower floors ----

// The edges of floor `i` that have no floor above them
function openEdges(floors, i) {
  const [f, above] = [floors[i], floors[i + 1]]
  const lines = above && gridLines([above])
  return outline(f).flatMap((run) => {
    if (!above) return [{ run, from: run.from, to: run.to }]
    const marks = [run.from, ...lines[run.axis === 'x' ? 0 : 1].filter((v) => v > run.from + 0.05 && v < run.to - 0.05), run.to]
    const inside = run.at - run.way * 0.05
    const found = []
    for (let k = 0; k < marks.length - 1; k++) {
      const middle = (marks[k] + marks[k + 1]) / 2
      if (run.axis === 'x' ? covers(above, middle, inside) : covers(above, inside, middle)) continue
      if (found.at(-1)?.to === marks[k]) found.at(-1).to = marks[k + 1]
      else found.push({ run, from: marks[k], to: marks[k + 1] })
    }
    return found.filter((edge) => edge.to - edge.from > 0.6)
  })
}

function parapets(m, spec, floors, i) {
  const y = floors[i].y + floors[i].height
  return openEdges(floors, i).map(({ run, from, to }) => {
    if (run.axis === 'z') {
      // Tuck in behind the parapets at outer corners, and meet them at inner ones
      if (from === run.from) from += run.inner[0] ? -0.5 : 0.5
      if (to === run.to) to += run.inner[1] ? 0.5 : -0.5
    }
    return onto(run, parapet(m, spec, to - from, seenFrom(run)), y, from, to)
  })
}

function paving(m, f, above) {
  const [xs, zs] = gridLines([f, above])
  const items = []
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < xs.length - 1; i++) {
      const [x, z] = [(xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2]
      if (covers(f, x, z) && !covers(above, x, z)) items.push(box(m.paving, xs[i], f.y + f.height - 0.3, zs[j], xs[i + 1] - xs[i], 0.32, zs[j + 1] - zs[j]))
    }
  }
  return items
}

function balcony(m, spec, b) {
  const style = spec.architecture
  const kind = railKind(spec)
  const look = { high: 3.2, ...railLook(m, kind) }
  const { y } = b
  const [x0, x1, z0, z1] = [b.x + 0.15, b.x + b.width - 0.15, b.z + 0.15, b.z + b.depth]
  const items = [
    box(m.trim, b.x, y - 0.55, b.z, b.width, 0.55, b.depth), box(m.paving, b.x + 0.1, y, b.z + 0.1, b.width - 0.2, 0.04, b.depth - 0.1),
    ...railing(m, kind, [x0, y, z0], [x1, y, z0], look), ...railing(m, kind, [x0, y, z0], [x0, y, z1], look), ...railing(m, kind, [x1, y, z0], [x1, y, z1], look),
  ]
  if (['modern', 'minimal', 'contemporary', 'glass', 'art_deco', 'brick'].includes(style)) items.push(box(m.light, b.x + 0.4, y - 0.59, b.z + 0.35, b.width - 0.8, 0.04, 0.1))
  else {
    // Brackets underneath
    const wood = { spanish: m.walnut, heritage: m.base, industrial: m.steel, tudor: m.beams, farmhouse: m.beams, tropical: m.walnut }[style] ?? m.trim
    const count = Math.max(1, Math.round(b.width / 5))
    const reach = b.depth * 0.85
    for (let i = 0; i <= count; i++) {
      const x = b.x + 0.2 + (i * (b.width - 0.75)) / count
      items.push(placed([moulding(wood, x, x + 0.35, -1.5, [[0, 0], [0.12, 0.05], [0.25 * reach, 0.35], [0.65 * reach, 0.62], [reach, 0.72], [reach, 0.95], [0, 0.95]])], 0, z1, 0, y))
    }
  }
  return items
}

export function buildOutside(layout, spec, m) {
  const outside = []
  const { floors } = layout
  const top = floors.at(-1)
  floors.forEach((f, i) => {
    const shell = tagged('walls', [])
    shell.name = `floor-${i}`
    for (const run of outline(f)) {
      const here = layout.openings.filter((o) => o.floor === i && o.face === run.face && Math.abs(o.at - run.at) < 0.01 && o.u > run.from - 0.01 && o.u + o.width < run.to + 0.01)
        .map((o) => ({ ...o, ...curved(o, spec.architecture), start: o.u, end: o.u + o.width, bottom: o.v, top: o.v + o.height }))
      shell.add(wall(m, run, f, here))
      outside.push(onto(run, facade(m, spec, describe(run, here, layout, i)), f.y))
    }
    outside.push(shell)
    if (f !== top) outside.push(tagged('terrace', paving(m, f, floors[i + 1])), tagged('railing', parapets(m, spec, floors, i)))
  })

  const roofY = top.y + top.height
  const hole = layout.roof_terrace && stairHole(layout.roof_terrace.stairs, spec.fittings.stairs)
  // Two thin sheets instead of a block, so the stairs can come up through them
  outside.push(tagged('terrace', [slab(m.roofTop, corners(top, 0.05), roofY, hole), slab(m.gypsum, corners(top, 0.05), roofY - 0.35, hole)]))
  if (FLAT.includes(spec.roof)) outside.push(tagged('railing', parapets(m, spec, floors, floors.length - 1)))
  outside.push(...buildRoof(layout, spec, m, seenFrom), tagged('balcony', layout.balconies.flatMap((b) => balcony(m, spec, b))))
  return new THREE.Group().add(...outside)
}
