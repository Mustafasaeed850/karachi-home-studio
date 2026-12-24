// Roofs over any outline, the solar panels on them, and the domes, tank and stair room that stand on flat ones
import * as THREE from 'three'
import { leaf } from './doors.js'
import { CORNICE, STYLES, column, dome, glazed, moulding, plate, tiles } from './facade.js'
import { beam, box, corners, covers, cylinder, finder, gridLines, outline, placed, rim, slab, tagged, wallShape } from './parts.js'

const SHELL = 0.35 // thickness of the outside walls
export const TOWER = 8 // height of the room over the stairs
export const FLAT = ['flat', 'domed']
export const TURN = { front: 0, rear: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }

// ---- sloped roofs ----
// A roof is a list of flat faces: `corners` seen from above, a `height(x, z)` over the walls, and the side it falls to.

// The biggest rectangles that fit into the outline. Each gets its own roof, and together they form the valleys.
function rectangles(f) {
  const [xs, zs] = gridLines([f])
  const found = []
  for (let a = 0; a < xs.length - 1; a++) for (let b = a + 1; b < xs.length; b++) for (let c = 0; c < zs.length - 1; c++) for (let d = c + 1; d < zs.length; d++) {
    let whole = true
    for (let i = a; i < b; i++) for (let j = c; j < d; j++) whole &&= covers(f, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)
    if (whole) found.push({ x0: xs[a], x1: xs[b], z0: zs[c], z1: zs[d] })
  }
  return found.filter((r) => !found.some((o) => o !== r && o.x0 <= r.x0 && o.x1 >= r.x1 && o.z0 <= r.z0 && o.z1 >= r.z1))
}

// How far a roof may reach past the walls without leaving the plot
const reachOver = (r, plot, by) => ({ x0: Math.max(r.x0 - by, -0.1), x1: Math.min(r.x1 + by, plot.width + 0.1), z0: Math.max(r.z0 - by, -0.5), z1: Math.min(r.z1 + by, plot.depth + 0.1) })
const boxed = (r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]
const inRect = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1

// The part of a polygon where the straight function `keep` is not negative
const clip = (polygon, keep) => polygon.flatMap(([x, z], i) => {
  const [p, q] = polygon[(i + 1) % polygon.length]
  const [a, b] = [keep(x, z), keep(p, q)]
  const cross = a * b < 0 ? [[x + ((p - x) * a) / (a - b), z + ((q - z) * a) / (a - b)]] : []
  return a >= 0 ? [[x, z], ...cross] : cross
})

// Slopes from the given sides of a rectangle up to where they meet
function tent(r, plot, sides, pitch, over) {
  const rise = { left: (x) => (x - r.x0) * pitch, right: (x) => (r.x1 - x) * pitch, front: (x, z) => (z - r.z0) * pitch, rear: (x, z) => (r.z1 - z) * pitch }
  return sides.map((side) => {
    const area = sides.reduce((left, other) => (other === side ? left : clip(left, (x, z) => rise[other](x, z) - rise[side](x, z))), boxed(reachOver(r, plot, over)))
    return { corners: area, height: rise[side], down: side, pitch, over: r }
  }).filter((face) => face.corners.length > 2)
}

// One surface over the whole outline, bent along `lines`
function sheet(f, plot, over, axis, lines, height, downAt) {
  const [xs, zs] = gridLines([f])
  const cells = []
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) if (covers(f, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) cells.push(reachOver({ x0: xs[i], x1: xs[i + 1], z0: zs[j], z1: zs[j + 1] }, plot, over))
  const marks = (a, b, more) => [...new Set([...cells.flatMap((c) => [c[a], c[b]]), ...more].map((v) => Math.round(v * 1e3) / 1e3))].sort((p, q) => p - q)
  const [X, Z] = [marks('x0', 'x1', axis === 'x' ? lines : []), marks('z0', 'z1', axis === 'z' ? lines : [])]
  const faces = []
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
    const [x, z] = [(X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2]
    if (X[i + 1] - X[i] < 0.02 || Z[j + 1] - Z[j] < 0.02 || !cells.some((c) => inRect(c, x, z))) continue
    const [a, b] = axis === 'x' ? [X[i], X[i + 1]] : [Z[j], Z[j + 1]]
    const [low, high] = [height(a), height(b)]
    const at = (v) => low + ((high - low) * (v - a)) / (b - a)
    faces.push({ corners: boxed({ x0: X[i], x1: X[i + 1], z0: Z[j], z1: Z[j + 1] }), height: axis === 'x' ? (px) => at(px) : (px, pz) => at(pz), down: downAt(axis === 'x' ? x : z), pitch: Math.abs(high - low) / (b - a) })
  }
  return faces
}

function facesOf(spec, f, plot, south) {
  const { roof, architecture } = spec
  const [x1, z1, middle] = [f.x + f.width, f.z + f.depth, f.x + f.width / 2]
  if (roof === 'gable' || roof === 'hip') {
    const parts = rectangles(f)
    const half = Math.max(...parts.map((r) => Math.min(r.x1 - r.x0, r.z1 - r.z0) / 2))
    const pitch = Math.min(roof === 'hip' ? 0.5 : { tudor: 0.95, farmhouse: 0.8 }[architecture] ?? 0.55, (roof === 'hip' ? 8 : 10.5) / half)
    return parts.flatMap((r) => {
      const wide = r.x1 - r.x0 > r.z1 - r.z0
      // A plain box shows its gable to the street. In other shapes each wing has its ridge along its length.
      const sides = roof === 'hip' ? ['left', 'right', 'front', 'rear'] : wide && parts.length > 1 ? ['front', 'rear'] : ['left', 'right']
      return tent(r, plot, sides, pitch, 1.1)
    })
  }
  if (roof === 'shed') {
    // Leans towards the south, where solar panels work best
    const along = south === 'left' || south === 'right'
    const [low, high] = along ? [f.x, x1] : [f.z, z1]
    const pitch = Math.min(0.2, 6 / (high - low))
    const up = south === 'left' || south === 'front'
    return sheet(f, plot, 1.1, along ? 'x' : 'z', [], (v) => (up ? v - low : high - v) * pitch, () => south)
  }
  if (roof === 'butterfly') {
    const pitch = Math.min(0.28, 5 / (f.width / 2))
    return sheet(f, plot, 1.1, 'x', [middle], (x) => Math.abs(x - middle) * pitch, (x) => (x < middle ? 'right' : 'left'))
  }
  // A long barrel
  const [half, rise] = [f.width / 2, Math.min(f.width * 0.17, 7)]
  const radius = (half ** 2 + rise ** 2) / (2 * rise)
  const lines = Array.from({ length: 19 }, (_, i) => f.x + (i * f.width) / 18)
  return sheet(f, plot, 0.8, 'x', lines, (x) => Math.sqrt(radius ** 2 - (x - middle) ** 2) - radius + rise, (x) => (x < middle ? 'left' : 'right'))
}

const DOWN = { front: [0, -1], rear: [0, 1], left: [-1, 0], right: [1, 0] }

// Covers the faces with a skin. The texture runs down the slope.
function cover(material, faces, y, inwards = false) {
  const [position, uv] = [[], []]
  for (const { corners: area, height, down, pitch } of faces) {
    const [dx, dz] = DOWN[down]
    const long = Math.hypot(1, pitch)
    const points = area.map(([x, z]) => [x, y + height(x, z), -z, x * Math.abs(dz) + z * Math.abs(dx), -(x * dx + z * dz) * long])
    for (let k = 1; k < points.length - 1; k++) {
      for (const p of inwards ? [points[0], points[k + 1], points[k]] : [points[0], points[k], points[k + 1]]) {
        position.push(p[0], p[1], p[2])
        uv.push(p[3], p[4])
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// Boards along the edges that no other face shares
function fascia(material, faces, y, thick) {
  const seen = new Map()
  for (const { corners: area, height, over } of faces) {
    area.forEach(([x, z], i) => {
      const [p, q] = area[(i + 1) % area.length]
      const key = [over ? `${over.x0} ${over.z0} ${over.x1}` : '', ((x + p) / 2).toFixed(2), ((z + q) / 2).toFixed(2)].join()
      if (seen.has(key)) seen.set(key, null)
      else seen.set(key, [[x, y + height(x, z) + thick / 2, z], [p, y + height(p, q) + thick / 2, q]])
    })
  }
  return [...seen.values()].filter(Boolean).map(([a, b]) => beam(material, a, b, 0.12, thick + 0.12))
}

// Is this point in the polygon? Its corners run anticlockwise as seen in the layout.
const inside = (area, x, z) => area.every(([a, b], i) => {
  const [p, q] = area[(i + 1) % area.length]
  return (p - a) * (z - b) - (q - b) * (x - a) > -0.02
})

// A wall standing on the walls below. `line` lists [along, height] points of its upper edge.
function gable(m, axis, way, at, line, y, seen) {
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(plate([[line[0][0], 0], [line.at(-1)[0], 0], ...line.toReversed()]), { depth: SHELL, bevelEnabled: false }), seen ? m.front : m.wall)
  if (axis === 'x') mesh.position.set(0, y, way < 0 ? -at - SHELL : -at)
  else {
    mesh.position.set(way < 0 ? at : at - SHELL, y, 0)
    mesh.rotation.y = Math.PI / 2
  }
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// Walls under a sloped roof, up to its underside
function attic(m, faces, f, y, seenFrom) {
  const items = []
  const peaks = []
  if (faces[0].over) {
    // Every part has walls under both ends of its ridge. One may rise above the roof of the part beside it.
    for (const r of new Set(faces.map((face) => face.over))) {
      const slopes = faces.filter((face) => face.over === r)
      if (slopes.length > 2) continue
      const across = slopes.some((face) => face.down === 'left') // the ridge runs away from the street
      const [from, to] = across ? [r.x0, r.x1] : [r.z0, r.z1]
      const peak = ((to - from) / 2) * slopes[0].pitch
      for (const [at, way] of across ? [[r.z0, -1], [r.z1, 1]] : [[r.x0, -1], [r.x1, 1]]) items.push(gable(m, across ? 'x' : 'z', way, at, [[from, 0], [(from + to) / 2, peak], [to, 0]], y, across && way < 0))
      if (across && !covers(f, (from + to) / 2, r.z0 - 1)) peaks.push([(from + to) / 2, r.z0, peak])
    }
  } else {
    const lines = { x: tidied(faces, 0), z: tidied(faces, 1) }
    for (const run of outline(f)) {
      const at = run.at - run.way * 0.03
      const top = (v) => { const [x, z] = run.axis === 'x' ? [v, at] : [at, v]; return Math.max(0, ...faces.filter((face) => inside(face.corners, x, z)).map((face) => face.height(x, z))) }
      const marks = [run.from, ...lines[run.axis].filter((v) => v > run.from + 0.05 && v < run.to - 0.05), run.to]
      const line = marks.map((v) => [v, top(Math.min(Math.max(v, run.from + 0.02), run.to - 0.02))])
      const [x, peak] = line.reduce((best, point) => (point[1] > best[1] ? point : best))
      if (peak < 0.15) continue
      items.push(gable(m, run.axis, run.way, run.at, line, y, seenFrom(run)))
      if (run.face === 'front' && x - run.from > 3 && run.to - x > 3) peaks.push([x, run.at, peak])
    }
  }
  // Small arched windows under the peaks
  for (const [x, z, peak] of peaks) {
    if (peak < 3.4) continue
    const size = Math.min(peak * 0.2, 1.1)
    const hole = { start: x - size, end: x + size, bottom: 0, top: size * 2, arch: size }
    items.push(placed([rim(m.trim, hole, 0.22, -0.12, 0.16), box(m.shade, x - size, 0, -0.02, size * 2, size, 0.03), ...glazed(m, 'plain', hole, 0.1).map((part) => { part.position.z += 0.24; return part })], 0, z, 0, y + Math.max(peak * 0.42 - size, 0.4)))
  }
  return items
}
const tidied = (faces, k) => [...new Set(faces.flatMap((face) => face.corners.map((point) => point[k])))].sort((a, b) => a - b)

// Steep tiled sides around a flat top, with windows in them
const MANSARD = { high: 6.6, back: 2.2 }
function mansard(m, skin, f, y, seenFrom) {
  const [low, top] = [corners(f, -0.15), corners(f, MANSARD.back)]
  const [position, uv] = [[], []]
  low.forEach((loop, l) => loop.forEach(([x, z], i) => {
    const next = (i + 1) % loop.length
    const [p, q] = loop[next]
    const [[a, b], [c, d]] = [top[l][i], top[l][next]]
    const flat = Math.abs(z - q) < 0.01
    const long = Math.hypot(MANSARD.high, MANSARD.back)
    const [bl, br, tr, tl] = [[x, y, -z, flat ? x : z, 0], [p, y, -q, flat ? p : q, 0], [c, y + MANSARD.high, -d, flat ? c : d, long], [a, y + MANSARD.high, -b, flat ? a : b, long]]
    for (const point of [bl, br, tr, bl, tr, tl]) {
      position.push(point[0], point[1], point[2])
      uv.push(point[3], point[4])
    }
  }))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  const sides = new THREE.Mesh(geometry, skin)
  sides.castShadow = sides.receiveShadow = true
  const items = [sides, slab(m.roofTop, top, y + MANSARD.high), slab(m.trim, low, y + 0.02)]
  for (const run of outline(f)) {
    const long = run.to - run.from
    const wrap = (parts, at = run.at) => (run.axis === 'x' ? placed(parts, (run.from + run.to) / 2, at, TURN[run.face]) : placed(parts, at, (run.from + run.to) / 2, TURN[run.face]))
    const ends = run.inner.map((inner) => long / 2 + (inner ? 1 : -1) * (MANSARD.back - (inner ? 0 : 0.5)))
    if (run.face === 'rear' || run.face === 'left') ends.reverse()
    const edge = wrap([moulding(m.trim, -ends[0], ends[1], 0, CORNICE)], run.at - run.way * MANSARD.back)
    edge.position.y = y + MANSARD.high - 0.3
    items.push(edge)
    if (!seenFrom(run) || long < 7) continue
    const count = Math.max(1, Math.floor((long - 2) / 7.5))
    for (let i = 0; i < count; i++) {
      const x = -long / 2 + ((i + 0.5) * long) / count
      const hole = { start: x - 1.5, end: x + 1.5, bottom: 1.4, top: 4.9, arch: 0.7 }
      const window = wrap([box(m.trim, x - 1.9, 0.9, 0.35, 3.8, 0.4, 2.4), box(m.trim, x - 1.9, 1.3, 0.45, 0.4, 3.9, 2.2), box(m.trim, x + 1.5, 1.3, 0.45, 0.4, 3.9, 2.2), box(m.trim, x - 2.05, 5.2, 0.2, 4.1, 0.3, 2.6), box(m.shade, x - 1.5, 1.3, 0.9, 3, 3.9, 0.1),
        ...glazed(m, 'grid', hole, 0.16).map((part) => { part.position.z -= 0.4; return part })])
      window.position.y = y
      items.push(window)
    }
  }
  return items
}

// ---- solar panels ----

const [PANEL_WIDE, PANEL_LONG] = [3.72, 7.47]
// Lies on its back with its lower edge towards the street
function panel(m) {
  const items = [box(m.solar, -PANEL_WIDE / 2 + 0.06, 0.02, -PANEL_LONG / 2 + 0.06, PANEL_WIDE - 0.12, 0.09, PANEL_LONG - 0.12)]
  for (const x of [-PANEL_WIDE / 2, PANEL_WIDE / 2 - 0.08]) items.push(box(m.metal, x, 0, -PANEL_LONG / 2, 0.08, 0.13, PANEL_LONG))
  for (const z of [-PANEL_LONG / 2, PANEL_LONG / 2 - 0.08]) items.push(box(m.metal, -PANEL_WIDE / 2, 0, z, PANEL_WIDE, 0.13, 0.08))
  return items
}
function tilted(items, x, y, z, side, angle) {
  const slope = placed(items, 0, 0)
  slope.rotation.x = angle
  return placed([slope], x, z, TURN[side], y)
}

const AROUND = { front: ['front', 'left', 'right', 'rear'], rear: ['rear', 'left', 'right', 'front'], left: ['left', 'front', 'rear', 'right'], right: ['right', 'front', 'rear', 'left'] }
// The biggest group of places that touch each other
function together(found, w, d) {
  const left = new Set(found)
  let best = []
  for (const first of found) {
    if (!left.delete(first)) continue
    const group = [first]
    for (const a of group) for (const b of left) if (Math.abs(a.x - b.x) < w + 0.1 && Math.abs(a.z - b.z) < d + 0.1) { left.delete(b); group.push(b) }
    if (group.length > best.length) best = group
  }
  return best
}

// Places on the slopes in straight rows, starting with the slope that looks south
export function slopeSpots(faces, south, count) {
  const spots = []
  const highest = (x, z) => faces.filter((face) => inside(face.corners, x, z)).reduce((best, face) => (best && best.height(x, z) >= face.height(x, z) ? best : face), null)
  const [xs, zs] = [tidied(faces, 0), tidied(faces, 1)]
  for (const side of AROUND[south]) {
    const slope = faces.filter((face) => face.down === side)
    if (!slope.length || spots.length >= count) continue
    const long = (PANEL_LONG + 0.15) * Math.cos(Math.atan(Math.min(Math.max(...slope.map((face) => face.pitch)), 1)))
    const [w, d] = side === 'front' || side === 'rear' ? [PANEL_WIDE + 0.1, long] : [long, PANEL_WIDE + 0.1]
    // Slide the rows around until most panels fit
    let best = []
    for (let a = 0.9; a < w + 0.9; a += 0.9) for (let b = 0.9; b < d + 0.9; b += 0.9) {
      const found = []
      for (let z = zs.at(-1) - b - d / 2; z > zs[0] + d / 2 + 0.6; z -= d) for (let x = xs[0] + a + w / 2; x < xs.at(-1) - w / 2 - 0.6; x += w) {
        const here = highest(x, z)
        if (!here || here.down !== side) continue
        const lies = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([s, t]) => {
          const [px, pz] = [x + s * (w / 2 + 0.2), z + t * (d / 2 + 0.2)]
          const face = highest(px, pz)
          return face && face.down === side && Math.abs(face.height(px, pz) - here.height(px, pz)) < 0.4
        })
        if (lies) found.push({ x, z, y: here.height(x, z), side, angle: Math.atan(here.pitch) })
      }
      const group = together(found, w, d)
      if (group.length > best.length) best = group
      if (best.length >= count - spots.length) break
    }
    if (best.length > 2) spots.push(...best.slice(0, count - spots.length))
  }
  return spots
}

const TILT = 0.4 // about 23 degrees
function racks(m, solar, y) {
  const { south, raised } = solar
  const spots = solar.spots.slice(0, solar.count)
  const lift = raised ? 8.4 : 0.5
  const [half, rise] = [(PANEL_LONG / 2) * Math.cos(TILT), PANEL_LONG * Math.sin(TILT)]
  return spots.flatMap(({ x, z }) => {
    const [dx] = DOWN[south]
    const next = spots.some((s) => (dx ? Math.abs(s.x - x) < 0.1 && Math.abs(s.z - z - 3.7) < 0.2 : Math.abs(s.z - z) < 0.1 && Math.abs(s.x - x - 3.7) < 0.2))
    const legs = (at) => [placed([
      beam(m.metal, [at, lift - 0.12, -half], [at, lift + rise - 0.12, half], 0.16), box(m.metal, at - 0.08, 0, -half + 0.3, 0.16, lift + 0.05, 0.16), box(m.metal, at - 0.08, 0, half - 0.6, 0.16, lift + rise * 0.92, 0.16),
    ], x, z, TURN[south], y)]
    const way = south === 'front' || south === 'right' ? 1 : -1 // which end of the row the next panel is on
    return [tilted(panel(m), x, y + lift + rise / 2, z, south, TILT), ...legs(-way * 1.8), ...(next ? [] : legs(way * 1.8))]
  })
}

// ---- what stands on a flat roof ----

const ORNATE = ['heritage', 'classic', 'neoclassical', 'colonial', 'spanish', 'art_deco']

// Where the domes and the water tank go. The roof terrace keeps clear of them.
export function onTop(layout, spec) {
  const top = layout.floors.at(-1)
  const y = top.y + top.height
  const terrace = layout.roof_terrace
  const stairs = terrace?.stairs ?? layout.rooms.find((r) => r.floor === layout.floors.length - 1 && r.stairs)?.stairs
  const radius = Math.cbrt((layout.water?.roof_cubic_ft ?? 70) / (2.4 * Math.PI))
  const tank = { radius, x: stairs ? stairs.x + stairs.width / 2 : top.x + radius + 1.4, z: stairs ? stairs.z + stairs.depth - radius - 0.8 : top.z + top.depth - radius - 1.4, y: y + (terrace ? TOWER + 0.4 : 0) }
  if (spec.roof !== 'domed') return { tank, kiosks: [], dome: null }

  const front = outline(top).filter((run) => run.face === 'front').sort((a, b) => a.at - b.at || b.to - b.from - (a.to - a.from))[0]
  const size = Math.min(3.6, (front.to - front.from) * 0.2)
  const kiosks = ORNATE.includes(spec.architecture) && size > 1.8 ? [front.from, front.to - size].map((x) => ({ x, y, z: front.at, size })) : []
  const taken = finder(0, 0, 0, 0)
  if (stairs) taken.keep([stairs.x - 1, stairs.x + stairs.width + 1, stairs.z - 3.5, stairs.z + stairs.depth + 0.6])
  else taken.keep([top.x, top.x + 9, tank.z - 4, top.z + top.depth])
  for (const k of kiosks) taken.keep([k.x - 0.4, k.x + size + 0.4, k.z, k.z + size + 0.8])
  if (layout.washing?.place === 'roof') taken.keep([layout.washing.x, layout.washing.x + layout.washing.width, layout.washing.z, layout.washing.z + layout.washing.depth])
  if (layout.geyser?.place === 'roof') taken.keep([layout.geyser.x - 3, layout.geyser.x + 3, layout.geyser.z - 3.4, layout.geyser.z + 3])
  for (const s of layout.solar?.spots ?? []) taken.keep([s.x - 4, s.x + 4, s.z - 4, s.z + 4])
  const best = Math.min(5.5, Math.min(top.width, top.depth) * 0.17)
  for (const r of [best, best * 0.75, best * 0.55]) {
    const around = r * 1.25 + 0.7
    for (let z = top.z + around; z < top.z + top.depth - around; z += 1) {
      for (let i = 0; i < top.width / 2; i++) for (const way of [1, -1]) {
        const x = top.x + top.width / 2 + i * way
        if ([[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => covers(top, x + a * around, z + b * around)) && taken.free([x - around, x + around, z - around, z + around])) return { tank, kiosks, dome: { x, y, z, r } }
      }
    }
  }
  return { tank, kiosks, dome: null }
}

const kiosk = (m, { x, y, z, size }) => {
  const items = [box(m.base, x, y, z, size, 3, size), box(m.base, x - 0.02, y + 3, z - 0.1, size + 0.04, 0.22, size + 0.2), box(m.base, x - 0.02, y + 6.4, z - 0.25, size + 0.04, 0.35, size + 0.5)]
  for (const a of [0.4, size - 0.4]) for (const b of [0.4, size - 0.4]) items.push(column(m.base, x + a, y + 3.2, z + b, 3.25, 0.2))
  return [...items, ...dome(m.white, m, x + size / 2, y + 6.75, z + size / 2, size * 0.42)]
}
// A big dome on a drum with small windows
const mainDome = (m, { x, y, z, r }) => [
  cylinder(m.trim, x, y, z, r * 1.2, 0.5), cylinder(m.front, x, y + 0.5, z, r * 1.06, r * 0.62), cylinder(m.trim, x, y + 0.5 + r * 0.62, z, r * 1.2, 0.3),
  ...Array.from({ length: 12 }, (_, i) => placed([box(m.shade, -r * 0.11, 0, 0, r * 0.22, r * 0.4, 0.05)], x + Math.sin((i * Math.PI) / 6) * r * 1.09, z - Math.cos((i * Math.PI) / 6) * r * 1.09, (i * Math.PI) / 6, y + 0.5 + r * 0.12)),
  ...dome(m.white, m, x, y + 0.8 + r * 0.62, z, r),
]

const waterTank = (m, { x, y, z, radius }) => [
  ...[-1, 1].map((side) => box(m.concrete, x + side * radius * 0.6 - 0.25, y, z - radius, 0.5, 0.8, radius * 2)), cylinder(m.tank, x, y + 0.8, z, radius, radius * 2.2),
  ...[0.5, 1, 1.5].map((up) => cylinder(m.tank, x, y + 0.8 + radius * up, z, radius * 1.03, 0.12)),
  cylinder(m.tank, x, y + 0.8 + radius * 2.2, z, radius, radius * 0.4, radius * 0.45), cylinder(m.tankLid, x, y + 0.8 + radius * 2.6, z, radius * 0.42, 0.2),
]

// The room at the top of the stairs. Its door is on the side of the house's middle.
function stairTower(m, spec, { stairs: s, y }) {
  const [w, d] = [s.width + 0.7, s.depth]
  const x0 = s.side === 'left' ? s.x : s.x - 0.7
  const [from, to] = s.side === 'left' ? [w - 3.4, w - 0.6] : [0.6, 3.4]
  const doorway = { start: from, end: to, bottom: 0, top: 7 }
  const items = []
  for (const [holes, length, x, z, turn] of [
    [[doorway], w, 0, s.z + SHELL, 0], [[], w, 0, s.z + d, 0], [[], d - 2 * SHELL, 0, s.z + SHELL, Math.PI / 2], [[], d - 2 * SHELL, w - SHELL, s.z + SHELL, Math.PI / 2],
  ]) {
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape(0, length, TOWER, holes), { depth: SHELL, bevelEnabled: false }), turn ? m.wall : [m.front, m.trim])
    mesh.position.set(x0 + x, y, -z)
    mesh.rotation.y = turn
    mesh.castShadow = mesh.receiveShadow = true
    items.push(mesh)
  }
  items.push(placed(leaf(m, 'flush', 2.7, 6.9), x0 + (from + to) / 2, s.z + 0.18, 0, y + 0.03))
  const { top } = STYLES[spec.architecture]
  if (top === 'tiled') items.push(placed(tiles(m, x0, x0 + w, 0.7, 1), 0, s.z, 0, y + TOWER))
  if (top === 'merlons') items.push(placed([moulding(m.base, x0, x0 + w, -0.4, [[0, 0.62], [1, 0.2], [1, 0.05], [0, 0.34]])], 0, s.z, 0, y + TOWER))
  items.push(box(top === 'merlons' ? m.base : m.trim, x0, y + TOWER, s.z - 0.3, w, 0.4, d + 0.5))
  return items
}

// ---- all of it together ----

// `seenFrom(run)` tells which walls show the front material.
export function buildRoof(layout, spec, m, seenFrom) {
  const top = layout.floors.at(-1)
  const y = top.y + top.height
  const { solar } = layout
  const items = []
  let panels = []
  if (FLAT.includes(spec.roof)) {
    const { tank, kiosks, dome: big } = onTop(layout, spec)
    items.push(...waterTank(m, tank), ...kiosks.flatMap((k) => kiosk(m, k)), ...(big ? mainDome(m, big) : []))
    if (layout.roof_terrace) items.push(...stairTower(m, spec, layout.roof_terrace))
    if (solar?.spots) panels = racks(m, solar, y)
  } else if (spec.roof === 'mansard') {
    items.push(...mansard(m, m.roof, top, y, seenFrom))
    if (solar) {
      // On the flat top, behind its edge
      const [f, spots] = [{ x: top.x + 3.4, z: top.z + 3.4, width: top.width - 6.8, depth: top.depth - 6.8 }, []]
      const across = solar.south === 'front' || solar.south === 'rear'
      const [w, d] = across ? [3.72, 8.2] : [8.2, 3.72]
      const deep = corners(top, MANSARD.back + 0.8)
      const free = (x, z) => deep.filter((loop) => loop.reduce((n, [a, b], i) => {
        const [p, q] = loop[(i + 1) % loop.length]
        return (b > z) !== (q > z) && x < ((p - a) * (z - b)) / (q - b) + a ? n + 1 : n
      }, 0) % 2).length % 2 === 1
      for (let z = f.z + f.depth - d / 2; z > f.z + d / 2 - 0.01; z -= d) for (let x = f.x + w / 2; x < f.x + f.width - w / 2 + 0.01; x += w) {
        if (spots.length < solar.count && [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => free(x + (a * w) / 2, z + (b * d) / 2))) spots.push({ x, z })
      }
      panels = racks(m, { ...solar, raised: false, spots }, y + MANSARD.high)
    }
  } else {
    const faces = facesOf(spec, top, layout.plot, solar?.south ?? { south: 'front', north: 'rear', east: 'left', west: 'right' }[spec.facing])
    const edge = { tudor: m.beams, tropical: m.slat }[spec.architecture] ?? m.trim
    items.push(cover(m.roof, faces, y + 0.4), cover(spec.architecture === 'tropical' ? m.slat : m.trim, faces, y, true), ...fascia(edge, faces, y, 0.4), ...attic(m, faces, top, y, seenFrom))
    if (solar) panels = slopeSpots(faces, solar.south, solar.count).map((s) => tilted(panel(m), s.x, y + s.y + 0.4 / Math.cos(s.angle) + 0.22, s.z, s.side, s.angle))
  }
  return [tagged('roof', items), tagged('solar', panels)]
}
