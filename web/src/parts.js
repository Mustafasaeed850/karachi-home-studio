// Small building blocks. Units are feet. Layout z runs from the street to the rear and Three.js z is its negative,
// so the street is at +z in the scene.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const SLAB = 0.9 // structure between a ceiling and the floor above it
export const LINING = 0.4 // half of an inner wall; rooms are inset by this on every side
export const CUT = 5.4 // the floor plan is drawn as if the walls were cut off at this height

// Repeatable "random" numbers
export const pseudo = (n) => (((Math.sin(n * 127.1) * 43758.5453) % 1) + 1) % 1

// Texture positions in feet, with the grain running along the longer side of each face
function feetUV(geometry, size) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  const [p, n, uv] = [g.attributes.position.array, g.attributes.normal.array, g.attributes.uv.array]
  for (let i = 0; i < p.length; i += 9) { // one triangle
    const [x, y, z] = [0, 1, 2].map((a) => Math.abs(n[i + a]) + Math.abs(n[i + 3 + a]) + Math.abs(n[i + 6 + a]))
    const flat = x >= y && x >= z ? 0 : y >= z ? 1 : 2 // the direction it faces
    let [a, b] = [flat ? 0 : 1, flat === 2 ? 1 : 2]
    if (size[a] > size[b]) [a, b] = [b, a]
    for (let k = 0; k < 3; k++) {
      uv[(i / 3 + k) * 2] = p[i + k * 3 + a] + size[a] / 2
      uv[(i / 3 + k) * 2 + 1] = p[i + k * 3 + b] + size[b] / 2
    }
  }
  return g
}

const shaded = (mesh) => {
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// Small edges and thin things need fewer triangles to look round, which keeps phones quick
const detail = (size, ...steps) => steps.find(([upTo]) => size < upTo)[1]
const softBox = (width, height, depth, round) => new RoundedBoxGeometry(width, height, depth, detail(round, [0.06, 1], [0.2, 2], [Infinity, 3]), Math.min(round, width / 2.1, height / 2.1, depth / 2.1))
const sidesOf = (radius) => detail(radius, [0.04, 8], [0.12, 12], [0.4, 20], [2, 32], [Infinity, 48])

export function box(material, x, y, z, width, height, depth, round = 0) {
  const geometry = round
    ? softBox(width, height, depth, round)
    : new THREE.BoxGeometry(width, height, depth)
  const mesh = shaded(new THREE.Mesh(feetUV(geometry, [width, height, depth]), material))
  mesh.position.set(x + width / 2, y + height / 2, -(z + depth / 2))
  return mesh
}

export function cylinder(material, x, y, z, radius, height, top = radius) {
  const mesh = shaded(new THREE.Mesh(new THREE.CylinderGeometry(top, radius, height, sidesOf(Math.max(top, radius))), material))
  mesh.position.set(x, y + height / 2, -z)
  return mesh
}

// Something turned on a lathe. `profile` lists [radius, height] from the bottom up; `long` stretches it from front to back.
export function turned(material, x, y, z, profile, long = 1, sides = Math.min(sidesOf(Math.max(...profile.map(([r]) => r))) + 4, 32)) {
  const mesh = shaded(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), sides), material))
  mesh.position.set(x, y, -z)
  mesh.scale.z = long
  return mesh
}

export function ball(material, x, y, z, radius) {
  const sides = radius < 0.12 ? 8 : 20 // beads and buttons don't need to be that round
  const mesh = shaded(new THREE.Mesh(new THREE.SphereGeometry(radius, sides, Math.round(sides * 0.7)), material))
  mesh.position.set(x, y, -z)
  return mesh
}

// A smooth pipe through the points, for taps, hoses, handles and cables
export function pipe(material, points, radius, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, -z)), closed, 'catmullrom', 0.35)
  return shaded(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(points.length * (points.length > 20 ? 2 : 6), 12), radius, radius < 0.06 ? 6 : 8, closed), material))
}

// A flat drawing pulled out to `depth`. The drawing stands upright, x to the right and y up, facing the street.
export function cutout(material, shape, x, y, z, depth, bevel = 0) {
  const geometry = new THREE.ExtrudeGeometry(shape, bevel
    ? { depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 16 }
    : { depth, bevelEnabled: false, curveSegments: 20 })
  const mesh = shaded(new THREE.Mesh(geometry, material))
  mesh.position.set(x, y, -(z + depth) + bevel)
  return mesh
}

// A flat drawing seen from above, x to the right and y towards the rear, `thick` high with its underside at height y
export function flatShape(material, shape, y, thick, z = 0, smooth = 40) {
  const mesh = shaded(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: smooth }).rotateX(-Math.PI / 2), material))
  mesh.position.set(0, y, z)
  return mesh
}

// A picture or pattern on a flat card. `size` is how much of the texture shows, in feet for repeating patterns.
export function card(material, x, y, z, width, height, size = [1, 1], start = [0, 0]) {
  const geometry = new THREE.PlaneGeometry(width, height)
  const { uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, start[0] + uv.getX(i) * size[0], start[1] + uv.getY(i) * size[1])
  const mesh = shaded(new THREE.Mesh(geometry, material))
  mesh.position.set(x + width / 2, y + height / 2, -z)
  mesh.rotation.y = Math.PI // faces into the room when it hangs on the wall behind it
  return mesh
}

// A coloured block. It skips the texture work of `box`, so it suits things there are many of, such as books.
export function block(m, colour, x, y, z, width, height, depth, round = 0) {
  const geometry = round ? softBox(width, height, depth, round) : new THREE.BoxGeometry(width, height, depth)
  const mesh = tint(shaded(new THREE.Mesh(geometry, m.painted)), colour)
  mesh.position.set(x + width / 2, y + height / 2, -(z + depth / 2))
  return mesh
}

// A plump cushion with pinched corners, standing up. `lean` tips its top backwards.
export function pillow(material, x, y, z, width, height, thick, lean = 0) {
  const geometry = new THREE.SphereGeometry(1, 22, 14)
  const { position: p, uv } = geometry.attributes
  const square = (v) => Math.sign(v) * Math.abs(v) ** 0.48
  for (let i = 0; i < p.count; i++) {
    const [a, b] = [square(p.getX(i)), square(p.getY(i))]
    p.setXYZ(i, (a * width) / 2, (b * height) / 2, (p.getZ(i) * thick) / 2 * (1 - 0.4 * (a * b) ** 2))
    uv.setXY(i, (a * width) / 2, (b * height) / 2)
  }
  geometry.computeVertexNormals()
  const mesh = shaded(new THREE.Mesh(geometry, material))
  mesh.position.set(x, y + height / 2, -z)
  mesh.rotation.x = lean
  return mesh
}

// Cloth lying over a block and hanging down its sides and far end, with soft creases
export function drape(material, x, y, z, width, depth, drop) {
  const geometry = new THREE.PlaneGeometry(1, 1, 32, 26)
  const { position: p, uv } = geometry.attributes
  for (let i = 0; i < p.count; i++) {
    const [s, t] = [p.getX(i) * (width + 2 * drop), (p.getY(i) + 0.5) * (depth + drop)]
    const [side, end] = [Math.max(Math.abs(s) - width / 2, 0), Math.max(t - depth, 0)]
    const hang = Math.max(side, end)
    const crease = Math.sin(s * 1.9 + t * 1.3) * 0.5 + Math.sin(s * 3.7 - t * 2.6 + 1) * 0.3 + Math.sin(s * 1.1 + t * 5.3) * 0.2
    const wave = 0.05 + Math.sin((side ? t : s) * 5.2) * 0.07 * Math.min(hang / drop, 1)
    p.setXYZ(i, Math.sign(s) * (Math.min(Math.abs(s), width / 2) + (side ? wave : 0)), hang ? -hang : crease * 0.04, -(Math.min(t, depth) + (end ? wave : 0)))
    uv.setXY(i, s, t)
  }
  geometry.computeVertexNormals()
  const mesh = shaded(new THREE.Mesh(geometry, material))
  mesh.position.set(x, y, -z)
  return mesh
}

// Name the things in a group, so tapping them in the 3D view can open their choices
export function tagged(thing, items) {
  const group = new THREE.Group()
  if (items.length) group.add(...items)
  group.userData.thing = thing
  return group
}

// Move and turn things together
export function placed(items, x, z, turn = 0, y = 0) {
  const group = new THREE.Group()
  if (items.length) group.add(...items)
  group.position.set(x, y, -z)
  group.rotation.y = turn
  return group
}

// Give a shape its own colour without needing another material. Use it with `m.painted`.
export function tint(mesh, colour) {
  const { r, g, b } = new THREE.Color(colour)
  const { count } = mesh.geometry.attributes.position
  mesh.geometry.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => [r, g, b][i % 3]), 3))
  return mesh
}

// Outline of a window or door. `arch` is how much of its height is curved, and `sharp` gives the curve a point.
export function opening({ start, end, bottom, top, arch = 0, sharp = false }, by = 0, Kind = THREE.Path) {
  const [a, b, low, high] = [start + by, end - by, Math.max(bottom + by, by < 0 ? -0.01 : 0.002), top - by]
  const [middle, spring] = [(a + b) / 2, high - arch]
  const path = new Kind()
  path.moveTo(a, low).lineTo(a, spring)
  if (arch && sharp) path.bezierCurveTo(a, spring + arch * 0.62, middle - (b - a) * 0.17, high - arch * 0.16, middle, high).bezierCurveTo(middle + (b - a) * 0.17, high - arch * 0.16, b, spring + arch * 0.62, b, spring)
  else if (arch) path.absellipse(middle, spring, (b - a) / 2, arch, Math.PI, 0, true)
  else path.lineTo(b, spring)
  path.lineTo(b, low).closePath()
  return path
}

// Some architecture styles have curved tops on their windows, front doors and archways.
export const ARCHES = { heritage: 'pointed', spanish: 'round', colonial: 'low', tudor: 'low' }
export function curved({ kind, width, height }, architecture) {
  const style = ARCHES[architecture]
  if (!style || !['window', 'door', 'glass_door', 'arch'].includes(kind)) return {}
  if (style === 'pointed') return { arch: Math.min(width * 0.42, height * 0.3, 2.2), sharp: true }
  return { arch: style === 'round' ? Math.min(width * 0.5, height * 0.32, 2.4) : Math.min(width * 0.16, 0.8) }
}

// A border `wide` across around an opening, from z to z + depth
export function rim(material, hole, wide, z, depth) {
  const shape = opening(hole, -wide, THREE.Shape)
  shape.holes.push(opening(hole))
  const mesh = shaded(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 }), material))
  mesh.position.z = -(z + depth)
  return mesh
}

// A straight bar between two points
export function beam(material, from, to, width, height = width) {
  const [a, b] = [from, to].map(([x, y, z]) => new THREE.Vector3(x, y, -z))
  const long = a.distanceTo(b)
  const mesh = shaded(new THREE.Mesh(feetUV(new THREE.BoxGeometry(width, height, long), [width, height, long]), material))
  mesh.position.copy(a).lerp(b, 0.5)
  mesh.lookAt(b)
  return mesh
}

// A railing standing on the line between two points, which may climb: glass, bars, turned or wooden balusters, cables,
// a pierced screen or a solid wall
export function railing(m, kind, from, to, { high = 3, hand = m.wood, post = m.black, solid = m.wall } = {}) {
  const [dx, dy, dz] = to.map((v, i) => v - from[i])
  const long = Math.hypot(dx, dz)
  const on = (t, up) => [from[0] + dx * t, from[1] + dy * t + up, from[2] + dz * t]
  const fence = (posts, thick) => Array.from({ length: posts + 1 }, (_, i) => beam(post, on(i / posts, 0), on(i / posts, high), thick))
  if (kind === 'solid') return [beam(solid, on(0, high / 2), on(1, high / 2), 0.36, high), beam(hand, on(0, high + 0.05), on(1, high + 0.05), 0.5, 0.12)]
  if (kind === 'cable') {
    return [beam(hand, on(0, high), on(1, high), 0.2, 0.08), ...fence(Math.max(1, Math.round(long / 4)), 0.11),
      ...Array.from({ length: 7 }, (_, i) => beam(m.metal, on(0, 0.3 + (i * (high - 0.55)) / 6), on(1, 0.3 + (i * (high - 0.55)) / 6), 0.035))]
  }
  if (kind === 'wood') return [beam(hand, on(0, high), on(1, high), 0.36, 0.16), beam(hand, on(0, 0.22), on(1, 0.22), 0.2, 0.14), ...fence(Math.max(1, Math.round(long / 0.46)), 0.13)]
  const items = [beam(hand, on(0, high), on(1, high), kind === 'turned' ? 0.34 : 0.22, kind === 'turned' ? 0.2 : 0.12)]
  if (kind === 'glass' || kind === 'jali') {
    const top = high - (kind === 'glass' ? 0.12 : 0.05)
    const sheet = new THREE.Shape([new THREE.Vector2(0, 0.12), new THREE.Vector2(long, dy + 0.12), new THREE.Vector2(long, dy + top), new THREE.Vector2(0, top)])
    const panel = shaded(new THREE.Mesh(new THREE.ExtrudeGeometry(sheet, { depth: 0.05, bevelEnabled: false }), kind === 'glass' ? m.railGlass : m.jali))
    panel.position.set(from[0], from[1], -from[2])
    panel.rotation.y = Math.atan2(dz, dx)
    items.push(panel)
    const posts = Math.max(1, Math.round(long / 4))
    for (let i = 0; i <= posts; i++) items.push(beam(post, on(i / posts, 0), on(i / posts, high), kind === 'glass' ? 0.08 : 0.3))
    if (kind === 'jali') items.push(beam(hand, on(0, 0.1), on(1, 0.1), 0.24, 0.2))
    return items
  }
  const count = Math.max(1, Math.round(long / (kind === 'bars' ? 0.4 : 0.62)))
  for (let i = 0; i <= count; i++) {
    const [x, y, z] = on(i / count, 0)
    if (kind === 'bars') {
      items.push(beam(post, [x, y, z], [x, y + high, z], 0.055))
      if (i % 3 === 1) items.push(ball(post, x, y + high * 0.55, z, 0.085))
    } else items.push(turned(post, x, y, z, [[0.13, 0], [0.13, 0.22], [0.07, 0.34], [0.15, high * 0.32], [0.13, high * 0.45], [0.06, high * 0.72], [0.1, high * 0.8], [0.13, high * 0.88], [0.13, high]], 1, 14))
  }
  if (kind === 'bars') items.push(beam(post, on(0, 0.18), on(1, 0.18), 0.07))
  return items
}

// A wall drawn from the side: `holes` are the openings in it.
export function wallShape(start, end, height, holes) {
  const shape = new THREE.Shape()
  shape.moveTo(start, 0).lineTo(end, 0).lineTo(end, height).lineTo(start, height).closePath()
  shape.holes = holes.map((h) => opening(h))
  return shape
}

export const inset = (r, by = LINING) => ({ x0: r.x + by, x1: r.x + r.width - by, z0: r.z + by, z1: r.z + r.depth - by })

// Finds empty places in a rectangle and remembers what is taken. Rectangles are [x0, x1, z0, z1].
export function finder(x0, x1, z0, z1) {
  const taken = []
  const free = (a) => !taken.some((b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2])
  return {
    free, keep: (...areas) => taken.push(...areas),
    trim: (area) => { taken[taken.length - 1] = area }, // take less than the last place asked for
    // The first free place for something `w` wide and `d` deep, starting from the right and the street, or from the rear
    place(w, d, fromRear = false) {
      for (let i = 0; i * 0.5 <= z1 - z0 - d; i++) {
        const z = fromRear ? z1 - d - i * 0.5 : z0 + i * 0.5
        for (let x = x1 - w; x >= x0; x -= 0.5) {
          if (!free([x, x + w, z, z + d])) continue
          taken.push([x, x + w, z, z + d])
          return { x, z }
        }
      }
      return null
    },
    // The free place whose middle is closest to a point
    near(w, d, [px, pz]) {
      let best = null
      for (let z = z0; z <= z1 - d; z += 0.5) for (let x = x0; x <= x1 - w; x += 0.5) {
        const far = Math.hypot(x + w / 2 - px, z + d / 2 - pz)
        if ((!best || far < best.far) && free([x, x + w, z, z + d])) best = { x, z, far }
      }
      if (best) taken.push([best.x, best.x + w, best.z, best.z + d])
      return best
    },
  }
}

// ---- the outline of a floor ----

const tidy = (values) => [...new Set(values.map((v) => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b)

// Is this point on the floor, and not in one of its open parts?
const within = (r, x, z) => x > r.x && x < r.x + r.width && z > r.z && z < r.z + r.depth
export const covers = (f, x, z) => within(f, x, z) && !f.cuts.some((c) => within(c, x, z))

// Lines along all the walls of these floors, from left to right and from the street to the rear
export function gridLines(floors) {
  const parts = floors.flatMap((f) => [f, ...f.cuts])
  return [tidy(parts.flatMap((p) => [p.x, p.x + p.width])), tidy(parts.flatMap((p) => [p.z, p.z + p.depth]))]
}

// The outside walls of a floor as straight runs. `way` is the direction they face: -1 to the street or the left.
// `inner` tells for each end if the building carries on past it, as at the back of an open corner. `cut` is the open part in front.
export function outline(f) {
  const [xs, zs] = gridLines([f])
  const full = (i, j) => i >= 0 && j >= 0 && i < xs.length - 1 && j < zs.length - 1 && covers(f, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)
  const runs = []
  const trace = (face, axis, way, lines, marks, inside, beyond) => lines.forEach((at, line) => {
    let start = null
    for (let k = 0; k < marks.length; k++) {
      const wall = inside(k, line) && !beyond(k, line)
      if (wall && start === null) start = k
      if (wall || start === null) continue
      const [from, to] = [marks[start], marks[k]]
      const [middle, out] = [(from + to) / 2, at + way * 0.05]
      const cut = f.cuts.find((c) => (axis === 'x' ? within(c, middle, out) : within(c, out, middle)))
      runs.push({ face, axis, way, at, from, to, inner: [beyond(start - 1, line), beyond(k, line)], cut })
      start = null
    }
  })
  trace('front', 'x', -1, zs, xs, (i, j) => full(i, j), (i, j) => full(i, j - 1))
  trace('rear', 'x', 1, zs, xs, (i, j) => full(i, j - 1), (i, j) => full(i, j))
  trace('left', 'z', -1, xs, zs, (j, i) => full(i, j), (j, i) => full(i - 1, j))
  trace('right', 'z', 1, xs, zs, (j, i) => full(i - 1, j), (j, i) => full(i, j))
  return runs
}

// Corners of a floor as closed loops: its outline first, then any courtyards. The walls move inwards by `by`.
export function corners(f, by = 0) {
  const runs = outline(f)
  const line = (run) => run.at - run.way * by
  // Walking with the building on the left
  const ends = ({ face, at, from, to }) => ({ front: [from, at, to, at], right: [at, from, at, to], rear: [to, at, from, at], left: [at, to, at, from] }[face])
  const left = new Set(runs)
  const loops = []
  while (left.size) {
    const first = left.values().next().value
    const loop = []
    let run = first
    do {
      left.delete(run)
      const [, , x, z] = ends(run)
      const next = runs.find((r) => ends(r)[0] === x && ends(r)[1] === z)
      loop.push(run.axis === 'x' ? [line(next), line(run)] : [line(run), line(next)])
      run = next
    } while (run !== first)
    loops.push(loop)
  }
  const width = (loop) => Math.max(...loop.map(([x]) => x)) - Math.min(...loop.map(([x]) => x))
  return loops.sort((a, b) => width(b) - width(a))
}

// A flat floor or ceiling, with an optional hole for the stairs. `area` is a rectangle or loops of corners.
export function slab(material, area, y, hole) {
  const [edge, ...courts] = Array.isArray(area) ? area : [[[area.x0, area.z0], [area.x1, area.z0], [area.x1, area.z1], [area.x0, area.z1]]]
  const points = (loop) => loop.map(([x, z]) => new THREE.Vector2(x, z))
  const shape = new THREE.Shape(points(edge))
  shape.holes = courts.map((loop) => new THREE.Path(points(loop)))
  if (hole) {
    const path = new THREE.Path()
    path.moveTo(hole.x0, hole.z0).lineTo(hole.x0, hole.z1).lineTo(hole.x1, hole.z1).lineTo(hole.x1, hole.z0).closePath()
    shape.holes.push(path)
  }
  const mesh = shaded(new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), material))
  mesh.position.y = y
  return mesh
}

// ---- the walls of a room ----

// Gaps in each wall of a room, as {start, end, bottom, top} in layout feet
export function gaps(room, layout) {
  const found = { front: [], rear: [], left: [], right: [] }
  for (const o of layout.openings.filter((o) => o.room === room.id)) {
    found[o.face].push({ start: o.u, end: o.u + o.width, bottom: o.v, top: o.v + o.height, outside: true, kind: o.kind, width: o.width, height: o.height })
  }
  for (const d of layout.doors.filter((d) => d.rooms.includes(room.id))) {
    const wall = d.axis === 'x' ? (Math.abs(d.z - room.z) < 0.01 ? 'front' : 'rear') : (Math.abs(d.x - room.x) < 0.01 ? 'left' : 'right')
    const middle = d.axis === 'x' ? d.x : d.z
    found[wall].push({ start: middle - d.width / 2, end: middle + d.width / 2, bottom: 0, top: d.height, kind: d.kind === 'arch' ? 'arch' : 'inner', width: d.width, height: d.height })
  }
  return found
}

// The same room with x or z running the other way, for things that are arranged for one side of a house.
// Show what is made for it in a group whose scale is -1 in that direction.
export function flipped(room, layout, fx, fz) {
  const swap = { ...(fx && { left: 'right', right: 'left' }), ...(fz && { front: 'rear', rear: 'front' }) }
  const flip = (r) => ({ ...r, x: fx ? -r.x - r.width : r.x, z: fz ? -r.z - r.depth : r.z })
  const own = { ...flip(room), head: swap[room.head] ?? room.head, stairs: room.stairs && { ...flip(room.stairs), side: swap[room.stairs.side] ?? room.stairs.side } }
  return [own, {
    ...layout, rooms: [own], doors: layout.doors.filter((d) => d.rooms.includes(room.id)).map((d) => ({ ...d, x: fx ? -d.x : d.x, z: fz ? -d.z : d.z })),
    openings: layout.openings.filter((o) => o.room === room.id).map((o) => ({ ...o, face: swap[o.face] ?? o.face, u: (o.face === 'front' || o.face === 'rear' ? fx : fz) ? -o.u - o.width : o.u })),
  }]
}

// Stretches of a wall with no door in the way, longest first. Tall furniture keeps clear of windows too, and `aside` of them.
export function spans(room, layout, side, tall = false, aside = 0) {
  const r = inset(room)
  const [from, to] = side === 'front' || side === 'rear' ? [r.x0, r.x1] : [r.z0, r.z1]
  const found = []
  let start = from
  const blocked = gaps(room, layout)[side].filter((g) => tall || g.bottom < 1).sort((a, b) => a.start - b.start)
  for (const g of [...blocked, { start: to, end: to, bottom: 9 }]) {
    const space = g.bottom < 1 ? 0.45 : aside
    if (g.start - space > start) found.push([start, g.start - space])
    start = Math.max(start, g.end + space)
  }
  return found.sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
}

// Stand something against a wall. It is made with its back at z = 0, its middle at x = 0 and its front towards +z.
export function against(r, side, at, items, y = 0) {
  if (side === 'front') return placed(items, at, r.z0, 0, y)
  if (side === 'rear') return placed(items, at, r.z1, Math.PI, y)
  return side === 'left' ? placed(items, r.x0, at, -Math.PI / 2, y) : placed(items, r.x1, at, Math.PI / 2, y)
}

// Many small leaves. `at(i)` tells for each where it is, which way it faces and how light it is.
function leaves(material, count, leaf, seed, at) {
  const position = []
  const normal = []
  const uv = []
  const color = []
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let i = 0; i < count; i++) {
    const { place, out, shade } = at(i)
    a.set(pseudo(i + seed + 0.3) - 0.5, pseudo(i + seed + 0.5) - 0.5, pseudo(i + seed + 0.7) - 0.5).normalize()
    b.crossVectors(a, out).normalize()
    a.crossVectors(b, out).lerp(a, 0.45).normalize()
    const size = leaf * (0.7 + 0.6 * pseudo(i * 3 + seed))
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      c.copy(place).addScaledVector(a, s * size).addScaledVector(b, t * size)
      position.push(c.x, c.y, c.z)
      normal.push(out.x, out.y + 0.25, out.z)
      uv.push((s + 1) / 2, (t + 1) / 2)
      color.push(shade, shade, shade)
    }
  }
  const geometry = new THREE.BufferGeometry()
  for (const [name, values, n] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', color, 3]]) {
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, n))
  }
  geometry.normalizeNormals()
  return shaded(new THREE.Mesh(geometry, material))
}

// A ball of leaves that shares the soft shading of a ball
export function foliage(material, x, y, z, radius, count, leaf, seed = 1, squash = 0.85) {
  const [place, out] = [new THREE.Vector3(), new THREE.Vector3()]
  const mesh = leaves(material, count, leaf, seed, (i) => {
    const up = 1 - (2 * (i + 0.5)) / count
    const turn = i * 2.39996
    const flat = Math.sqrt(1 - up * up)
    const far = 0.55 + 0.45 * Math.sqrt(pseudo(i + seed))
    out.set(flat * Math.cos(turn), up * squash, flat * Math.sin(turn))
    place.copy(out).multiplyScalar(radius * far)
    return { place, out, shade: 0.42 + 0.58 * ((far - 0.55) / 0.45) * (0.72 + 0.28 * up) }
  })
  mesh.position.set(x, y, -z)
  return mesh
}

// A clipped hedge: a dark block covered in leaves
export function hedge(m, x, y, z, width, height, depth, leaf = 0.2) {
  const sides = [[[0, 0, 1], width, height, depth], [[0, 0, -1], width, height, depth], [[1, 0, 0], depth, height, width], [[-1, 0, 0], depth, height, width], [[0, 1, 0], width, depth, height]]
  const total = sides.reduce((sum, [, a, b]) => sum + a * b, 0)
  const marks = []
  let sum = 0
  for (const side of sides) marks.push([(sum += side[1] * side[2]) / total, side])
  const [place, out, across, along] = [0, 0, 0, 0].map(() => new THREE.Vector3())
  const mesh = leaves(m.leaf, Math.min(Math.round((total * 0.75) / (leaf * leaf)), 12000), leaf, x + z, (i) => {
    const pick = (i * 0.61803) % 1
    const [, [way, a, b, c]] = marks.find(([upTo]) => pick <= upTo) ?? marks.at(-1)
    out.set(...way)
    across.set(way[2] || way[1] ? 1 : 0, 0, way[0] ? 1 : 0)
    along.set(0, way[1] ? 0 : 1, way[1] ? 1 : 0)
    const deep = pseudo(i + 0.9)
    place.copy(out).multiplyScalar(c / 2 - deep * 0.12).addScaledVector(across, (pseudo(i + 0.2) - 0.5) * a).addScaledVector(along, (pseudo(i * 1.3 + 0.6) - 0.5) * b)
    return { place, out, shade: (1 - deep * 0.5) * (way[1] ? 1 : 0.62 + 0.38 * (place.y / height + 0.5)) }
  })
  mesh.position.set(x + width / 2, y + height / 2, -(z + depth / 2))
  return [block(m, '#36511f', x + 0.1, y, z + 0.1, width - 0.2, height - 0.12, depth - 0.2), mesh]
}

// A mirror image turns triangles inside out, so two corners of each trade places.
function unflip(geometry) {
  for (const { array, itemSize, count } of Object.values(geometry.attributes)) {
    for (let i = 0; i < count; i += 3) {
      for (let k = 0; k < itemSize; k++) {
        const [a, b] = [(i + 1) * itemSize + k, (i + 2) * itemSize + k]
        ;[array[a], array[b]] = [array[b], array[a]]
      }
    }
  }
}

// Every thing in a room that can be tapped has its own number, kept with each of its corners.
const things = [null]
const numbers = new Map()
function numberOf(thing, room) {
  if (!thing && !room) return 0
  const key = `${thing} ${room}`
  if (!numbers.has(key)) numbers.set(key, things.push({ thing: thing ?? 'room', room }) - 1)
  return numbers.get(key)
}
export const thingOf = (number) => things[number] ?? null
export const numbersOf = (thing, room) => things.flatMap((t, i) => (t && t.thing === thing && (!room || t.room === room) ? [i] : []))
export function mark(mesh, thing, room) {
  mesh.geometry.setAttribute('thing', new THREE.BufferAttribute(new Uint16Array(mesh.geometry.attributes.position.count).fill(numberOf(thing, room)), 1))
  return mesh
}

// Join everything that shares a material, so a whole floor draws in a few calls.
// Room floors and door leaves (hidden when you stand next to them) stay separate.
export function merge(group) {
  group.updateMatrixWorld(true)
  const home = group.matrixWorld.clone().invert()
  const buckets = new Map()
  const joined = []
  const matrix = new THREE.Matrix4()
  group.traverse((o) => {
    if (!o.isMesh || o.userData.room || o.parent.userData.leaf) return
    joined.push(o)
    let [thing, room] = [undefined, undefined]
    for (let at = o; at && at !== group.parent; at = at.parent) {
      thing ??= at.userData.thing
      room ??= at.userData.inRoom
    }
    const whole = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    whole.applyMatrix4(matrix.multiplyMatrices(home, o.matrixWorld))
    if (matrix.determinant() < 0) unflip(whole)
    const pieces = Array.isArray(o.material) ? whole.groups.map((g) => [o.material[g.materialIndex], g.start, g.count]) : [[o.material, 0, Infinity]]
    for (const [material, start, count] of pieces) {
      let piece = whole
      if (count !== Infinity) {
        piece = new THREE.BufferGeometry()
        for (const [name, at] of Object.entries(whole.attributes)) {
          piece.setAttribute(name, new THREE.BufferAttribute(at.array.slice(start * at.itemSize, (start + count) * at.itemSize), at.itemSize))
        }
      }
      piece.clearGroups()
      const cast = o.castShadow && !material.transparent // the sun shines through glass and sheer curtains
      const key = [material.uuid, cast, o.receiveShadow, Object.keys(piece.attributes).sort()].join()
      if (!buckets.has(key)) buckets.set(key, { material, cast, receive: o.receiveShadow, pieces: [] })
      piece.setAttribute('thing', new THREE.BufferAttribute(new Uint16Array(piece.attributes.position.count).fill(numberOf(thing, room)), 1))
      buckets.get(key).pieces.push(piece)
    }
  })
  for (const o of joined) {
    o.removeFromParent()
    o.geometry.dispose()
  }
  for (const { material, cast, receive, pieces } of buckets.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material)
    mesh.castShadow = cast
    mesh.receiveShadow = receive
    group.add(mesh)
  }
  return group
}

export function dispose(group) {
  group.traverse((o) => {
    o.geometry?.dispose()
    if (o.isSprite) {
      o.material.map.dispose()
      o.material.dispose()
    }
  })
}
