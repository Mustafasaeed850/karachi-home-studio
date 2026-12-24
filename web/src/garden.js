// Things that stand in a garden: plants, water, seats, games and a kitchen garden.
// Those that fill a place are made as (m, w, d) from x = 0 to w and z = 0 to d.
import * as THREE from 'three'
import { plant } from './furniture.js'
import { ball, beam, block, box, cylinder, foliage, hedge, pipe, placed, pseudo, tint, turned } from './parts.js'
import { palm, tree } from './street.js'

// Blades of grass over a green base
export function grass(m, x0, z0, x1, z1) {
  const count = Math.min(Math.round((x1 - x0) * (z1 - z0) * 45), 26000)
  const position = new Float32Array(count * 9)
  const normal = new Float32Array(count * 9)
  const uv = new Float32Array(count * 6)
  for (let i = 0; i < count; i++) {
    const x = x0 + pseudo(i + 0.1) * (x1 - x0)
    const z = z0 + pseudo(i * 1.7 + 0.4) * (z1 - z0)
    const turn = pseudo(i * 2.3) * 6.3
    const [dx, dz] = [Math.cos(turn) * 0.035, Math.sin(turn) * 0.035]
    const tall = 0.16 + pseudo(i * 3.1) * 0.2
    position.set([x - dx, 0.06, -z - dz, x + dx, 0.06, -z + dz, x + dz * 3, 0.06 + tall, -z + dx * 3], i * 9)
    normal.set([0, 1, 0, 0, 1, 0, 0, 1, 0], i * 9)
    uv.set([x, z, x, z, x, z + 0.3], i * 6)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  const mesh = new THREE.Mesh(geometry, m.blades)
  mesh.receiveShadow = true
  return mesh
}

export const gardenLight = (m, x, z) => [cylinder(m.black, x, 0, z, 0.09, 1.7), cylinder(m.lamp, x, 1.7, z, 0.13, 0.28), cylinder(m.black, x, 1.98, z, 0.2, 0.06)]

// ---- plants ----

const BLOOMS = ['rose', 'marigold', 'lavender', 'flower']
// Soil inside a low edge, planted in bands of colour
export function flowerBed(m, w, d) {
  const items = [box(m.kerb, 0, 0, 0, w, 0.32, d, 0.05), box(m.soil, 0.16, 0.3, 0.16, w - 0.32, 0.06, d - 0.32)]
  const rows = Math.max(1, Math.round((d - 0.5) / 0.85))
  const many = Math.max(1, Math.round((w - 0.5) / 0.8))
  for (let r = 0; r < rows; r++) for (let i = 0; i < many; i++) {
    const [x, z] = [0.25 + ((i + 0.5) * (w - 0.5)) / many, 0.25 + ((r + 0.5) * (d - 0.5)) / rows]
    const n = i * 7 + r * 3
    items.push(foliage(m[BLOOMS[(Math.floor(i / 3) + r) % 4]], x, 0.62 + pseudo(n) * 0.12, z, 0.44, 46, 0.13, n + w, 0.8))
  }
  return items
}

const roundBush = (m, x, z, r) => [foliage(m.leaf, x, r * 0.9, z, r, Math.round(230 * r), 0.15, x * 3 + z)]
// A ball of leaves on a stem in a square pot
const topiary = (m, x, z) => [box(m.front, x - 0.6, 0, z - 0.6, 1.2, 1.1, 1.2, 0.03), cylinder(m.trunk, x, 1, z, 0.07, 1.4), foliage(m.leaf, x, 3, z, 0.85, 260, 0.15, x + z, 1)]

export function bamboo(m, w, d) {
  const items = []
  const count = Math.round(5 + w * d * 0.9)
  for (let i = 0; i < Math.min(count, 22); i++) {
    const [x, z] = [w * (0.12 + 0.76 * pseudo(i + 0.3)), d * (0.15 + 0.7 * pseudo(i * 1.9 + 0.7))]
    const [tall, dx, dz] = [7 + pseudo(i + 5) * 4, (pseudo(i + 9) - 0.5) * 1.6, (pseudo(i + 13) - 0.5) * 1]
    const stem = beam(m.painted, [x, 0, z], [x + dx, tall, z + dz], 0.11)
    items.push(tint(stem, ['#7f9a43', '#94a653', '#6b8a3b'][i % 3]))
    for (const at of [0.52, 0.74, 0.95]) items.push(foliage(m.leaf, x + dx * at, tall * at, z + dz * at, 0.62, 34, 0.2, i * 5 + at, 0.7))
  }
  return items
}

const rock = (m, x, z, size, n) => {
  const geometry = new THREE.IcosahedronGeometry(size, 3)
  const p = geometry.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const bump = Math.sin(v.x * 3.1 / size + n) * Math.sin(v.y * 2.3 / size + n * 2) * 0.16 + Math.sin(v.z * 4.2 / size + n * 3) * 0.08
    v.multiplyScalar(1 + bump)
    p.setXYZ(i, v.x, v.y * 0.68, v.z * 0.86)
  }
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, m.boulder)
  mesh.position.set(x, size * 0.32, -z)
  mesh.rotation.y = n
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export const rocks = (m, w, d) => {
  const s = Math.min(w / 4.6, d / 3)
  return [rock(m, w * 0.36, d * 0.55, 1.25 * s, 1), rock(m, w * 0.72, d * 0.42, 0.8 * s, 2.4), rock(m, w * 0.6, d * 0.8, 0.5 * s, 4), ...roundBush(m, w * 0.16, d * 0.3, 0.42 * s)]
}
const stoneLantern = (m, w, d) => {
  const [x, z] = [w / 2, d / 2]
  return [cylinder(m.concrete, x, 0, z, 0.7, 0.35, 0.6), cylinder(m.concrete, x, 0.35, z, 0.26, 1.7, 0.22), box(m.concrete, x - 0.62, 2.05, z - 0.62, 1.24, 0.24, 1.24, 0.04), box(m.lamp, x - 0.36, 2.29, z - 0.36, 0.72, 0.72, 0.72),
    ...[-0.46, 0.3].flatMap((a) => [-0.46, 0.3].map((b) => box(m.concrete, x + a, 2.29, z + b, 0.16, 0.74, 0.16))), turned(m.concrete, x, 3, z, [[1.05, 0], [1.05, 0.1], [0.5, 0.42], [0.14, 0.56], [0.2, 0.74], [0, 0.9]], 1, 6)]
}

// ---- water ----

// Two bowls in a round basin, or a small one for a narrow yard
export function fountain(m, w) {
  const r = w / 2
  const s = r / 3.4
  const items = [
    turned(m.base, r, 0, r, [[r - 0.08, 0], [r - 0.08, 0.16], [r - 0.2 * s, 0.3], [r - 0.2 * s, 1.15 * s + 0.2], [r, 1.2 * s + 0.24], [r, 1.36 * s + 0.24], [r - 0.42 * s, 1.36 * s + 0.24], [r - 0.42 * s, 0.2]], 1, 40),
    cylinder(m.pool, r, 0.1, r, r - 0.4 * s, 0.14), cylinder(m.pond, r, 0.2, r, r - 0.4 * s, 1 * s + 0.08),
    turned(m.base, r, 0, r, [[0.7 * s, 0], [0.62 * s, 0.9 * s], [0.34 * s, 1.3 * s], [0.42 * s, 2.3 * s], [0.6 * s, 2.7 * s], [1.75 * s, 3.1 * s], [1.85 * s, 3.3 * s], [1.6 * s, 3.26 * s], [0.4 * s, 2.98 * s], [0.24 * s, 3.4 * s], [0.3 * s, 4.1 * s], [0.95 * s, 4.42 * s], [1 * s, 4.56 * s], [0.8 * s, 4.52 * s], [0.16 * s, 4.4 * s], [0.12 * s, 4.9 * s], [0.24 * s, 5.1 * s], [0, 5.36 * s]], 1, 32),
    cylinder(m.pond, r, 3.1 * s, r, 1.66 * s, 0.08), cylinder(m.pond, r, 4.42 * s, r, 0.88 * s, 0.05),
  ]
  // Falling water
  for (const [from, high, out, low, count] of [[1.8 * s, 3.28 * s, 0.34 * s, 1.2 * s, 14], [0.96 * s, 4.54 * s, 0.26 * s, 3.2 * s, 9]]) {
    for (let i = 0; i < count; i++) {
      const [x, z] = [Math.cos((i / count) * Math.PI * 2), Math.sin((i / count) * Math.PI * 2)]
      items.push(pipe(m.crystal, [0, 0.4, 0.8, 1].map((t) => [r + x * (from + out * t), high - (high - low) * t * t, r + z * (from + out * t)]), 0.035 * s))
    }
  }
  return items
}

export function pool(m, w, d) {
  const rail = (z) => pipe(m.metal, [[0.8, 0.5, z], [0.3, 2, z], [-0.7, 2.1, z], [-0.9, 1.3, z], [-0.9, 0.4, z]], 0.07)
  return [
    ...[[0, 0, w, 1], [0, d - 1, w, 1], [0, 1, 1, d - 2], [w - 1, 1, 1, d - 2]].map(([x, z, a, b]) => box(m.trim, x, 0, z, a, 0.62, b, 0.05)),
    box(m.pool, 1, 0.06, 1, w - 2, 0.06, d - 2), ...[0.95, d - 1.03].map((z) => box(m.pool, 1, 0.1, z, w - 2, 0.5, 0.08)), ...[0.95, w - 1.03].map((x) => box(m.pool, x, 0.1, 1, 0.08, 0.5, d - 2)),
    box(m.pond, 1, 0.14, 1, w - 2, 0.32, d - 2), ...[0, 1].map((i) => box(m.pool, 1, 0.1, d / 2 - 1.5, 1.1 - i * 0.5, 0.12 + i * 0.14, 3)),
    placed([rail(-0.8), rail(0.8)], w - 1.2, d / 2, Math.PI), ...Array.from({ length: Math.floor(w / 6) }, (_, i) => ball(m.lamp, 3 + i * 6, 0.32, d - 1.06, 0.13)),
  ]
}

// ---- seats ----

// Round table, four chairs and a sunshade
export const patio = (m, w) => {
  const items = [cylinder(m.wood, 0, 2.3, 0, 1.7, 0.1), cylinder(m.black, 0, 0, 0, 0.09, 8), cylinder(m.black, 0, 0, 0, 0.8, 0.12), turned(m.linen, 0, 7, 0, [[4, 0], [3.95, 0.06], [0.12, 1.35], [0, 1.4]], 1, 8)]
  for (let i = 0; i < 4; i++) {
    items.push(placed([
      box(m.linen, -0.75, 1.3, -0.1, 1.5, 0.22, 1.5, 0.08), box(m.linen, -0.75, 1.5, -0.2, 1.5, 1.5, 0.2, 0.08), ...[[-0.7, -0.1], [0.6, -0.1], [-0.7, 1.2], [0.6, 1.2]].map(([a, b]) => box(m.black, a, 0, b, 0.1, 1.3, 0.1)),
    ], Math.cos(i * 1.571 + 0.785) * 2.6, Math.sin(i * 1.571 + 0.785) * 2.6, i * 1.571 + 0.785 + Math.PI / 2 + Math.PI, 0))
  }
  const size = Math.min(w / 8, 1)
  const group = placed(items, w / 2, w / 2, 0, 0.1)
  group.scale.setScalar(size)
  return [group]
}

// A swing seat hanging in a wooden frame
const jhoola = (m, w, d) => {
  const items = [beam(m.walnut, [-3, 7, 0], [3, 7, 0], 0.3), box(m.walnut, -2, 1.5, -0.9, 4, 0.14, 1.8, 0.03), box(m.walnut, -2, 1.7, 0.8, 4, 1.7, 0.12, 0.03), box(m.linen, -1.9, 1.64, -0.8, 3.8, 0.3, 1.6, 0.1)]
  for (const side of [-3, 3]) for (const lean of [-1.5, 1.5]) items.push(beam(m.walnut, [side, 0, lean], [side, 7.1, 0], 0.24))
  for (const side of [-1.9, 1.9]) for (const at of [-0.75, 0.75]) items.push(pipe(m.brass, [[side, 1.6, at], [side, 4, at * 0.6], [side, 7, 0]], 0.03))
  return [placed(items, w / 2, d / 2, 0, 0.08)]
}

export const lounger = (m) => [
  box(m.walnut, 0.1, 0.5, 0, 2.2, 0.16, 6.4, 0.03), ...[[0.2, 0.3], [2.05, 0.3], [0.2, 5.9], [2.05, 5.9]].map(([a, b]) => box(m.walnut, a, 0, b, 0.16, 0.55, 0.16)), box(m.linen, 0.2, 0.66, 0.1, 2, 0.3, 4.4, 0.1), beam(m.linen, [1.2, 0.8, 4.4], [1.2, 2.3, 6.2], 2, 0.3),
]
const loungers = (m, w) => [placed(lounger(m), 0.2, 0), placed(lounger(m), w - 2.8, 0), cylinder(m.black, w / 2, 0, 5.2, 0.07, 6.6), turned(m.canvas, w / 2, 5.8, 5.2, [[2.7, 0], [2.65, 0.05], [0.1, 1], [0, 1.02]], 1, 8)]

const bench = (m, w) => [box(m.wood, 0, 1.35, 0.2, w, 0.14, 1.4, 0.04), ...[0.25, w - 0.65].map((x) => box(m.concrete, x, 0, 0.3, 0.4, 1.36, 1.2)), box(m.wood, 0, 2.1, 1.5, w, 0.9, 0.12, 0.03), ...[0.35, w - 0.5].map((x) => box(m.black, x, 1.3, 1.62, 0.12, 1.6, 0.1))]

// Logs burning in a ring of stones, with curved seats around it
const firePit = (m, w) => {
  const c = w / 2
  const items = [turned(m.rubble, c, 0, c, [[1.5, 0], [1.5, 1.05], [1.1, 1.05], [1.1, 0.3]], 1, 24), cylinder(m.shade, c, 0.1, c, 1.1, 0.3)]
  for (let i = 0; i < 5; i++) items.push(beam(m.trunk, [c + Math.cos(i * 1.25) * 0.8, 0.45, c + Math.sin(i * 1.25) * 0.8], [c, 1.05, c], 0.2))
  for (let i = 0; i < 4; i++) items.push(turned(m.lamp, c + (pseudo(i) - 0.5) * 0.7, 0.7, c + (pseudo(i + 3) - 0.5) * 0.7, [[0, 0], [0.2, 0.2], [0.14, 0.55], [0, 1 + pseudo(i + 7) * 0.4]], 1, 10))
  for (const turn of [0.6, 2.7, 4.8]) {
    const seat = new THREE.Shape()
    seat.absarc(0, 0, 3.9, turn, turn + 1.5).absarc(0, 0, 2.6, turn + 1.5, turn, true)
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(seat, { depth: 0.24, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2), m.wood)
    mesh.position.set(c, 1.2, -c)
    mesh.castShadow = mesh.receiveShadow = true
    items.push(mesh, ...[turn + 0.2, turn + 1.3].map((t) => cylinder(m.concrete, c + Math.cos(t) * 3.25, 0, c + Math.sin(t) * 3.25, 0.4, 1.2)))
  }
  return items
}

// ---- cooking outside ----

// A brick grill with a chimney and a worktop, standing with its back at z = d
export function barbecue(m, w, d) {
  const z = d - 2.2
  const items = [
    box(m.brick, 0, 0, z, w, 2.9, 2.2), box(m.stone, -0.1, 2.9, z - 0.15, w + 0.2, 0.16, 2.35, 0.03), box(m.shade, 0.5, 0.35, z - 0.03, 2, 1.7, 0.06), box(m.shade, w - 2.4, 0.35, z - 0.03, 1.8, 1.7, 0.06),
    box(m.brick, 0, 3.06, z + 0.2, 0.55, 2, 2), box(m.brick, 2.5, 3.06, z + 0.2, 0.55, 2, 2), box(m.brick, 0, 3.06, z + 1.8, 3.05, 2, 0.4), box(m.brick, -0.1, 5.06, z + 0.1, 3.25, 0.5, 2.1), box(m.brick, 0.6, 5.56, z + 0.6, 1.8, 2.6, 1.6), box(m.stone, 0.4, 8.16, z + 0.4, 2.2, 0.2, 2),
    box(m.shade, 0.55, 3.07, z + 0.3, 1.95, 0.2, 1.5), ...Array.from({ length: 8 }, (_, i) => box(m.metal, 0.65 + i * 0.24, 3.62, z + 0.3, 0.05, 0.05, 1.5)), ...Array.from({ length: 6 }, (_, i) => ball(m.lamp, 0.8 + i * 0.3, 3.32, z + 0.7 + (i % 2) * 0.5, 0.14)),
  ]
  if (w > 6.5) items.push(box(m.ceramic, w - 2.6, 3.08, z + 0.5, 1.8, 0.1, 1.3, 0.04), pipe(m.metal, [[w - 1.7, 3.1, z + 1.95], [w - 1.7, 4.1, z + 1.95], [w - 1.7, 4.1, z + 1.4], [w - 1.7, 3.85, z + 1.3]], 0.05), cylinder(m.clay, w - 3.4, 3.06, z + 1.3, 0.25, 0.7), cylinder(m.metal, w - 3.9, 3.06, z + 0.8, 0.4, 0.12))
  return items
}
const picnicTable = (m, w, d) => {
  const items = [box(m.wood, 0, 2.45, d / 2 - 1.4, w, 0.16, 2.8, 0.04)]
  for (const z of [0, d - 1]) items.push(box(m.wood, 0.2, 1.4, z, w - 0.4, 0.14, 1, 0.04))
  for (const x of [0.8, w - 1]) items.push(beam(m.walnut, [x, 0, 0.3], [x, 2.45, d / 2 + 0.6], 0.2), beam(m.walnut, [x, 0, d - 0.3], [x, 2.45, d / 2 - 0.6], 0.2), beam(m.walnut, [x, 1.3, 0], [x, 1.3, d], 0.2))
  return [...items, block(m, '#c8553d', w / 2 - 1.4, 2.62, d / 2 - 0.5, 1, 0.05, 1), block(m, '#e2b04a', w / 2 + 0.4, 2.62, d / 2 - 0.5, 1, 0.05, 1), turned(m.ceramic, w / 2, 2.62, d / 2, [[0.2, 0], [0.45, 0.3], [0.4, 0.3], [0, 0.1]])]
}

// ---- games ----

export function swings(m, w, d) {
  const items = [beam(m.car2, [0.6, 7.6, d / 2], [w - 0.6, 7.6, d / 2], 0.24)]
  for (const x of [0.6, w - 0.6]) for (const z of [0.4, d - 0.4]) items.push(beam(m.car2, [x, 0, z], [x, 7.7, d / 2], 0.2))
  const seats = w > 8 ? 2 : 1
  for (let i = 0; i < seats; i++) {
    const x = (w * (i + 1)) / (seats + 1)
    const lean = i ? 0.5 : -0.2
    items.push(block(m, i ? '#e2b04a' : '#3f8fb0', x - 0.8, 1.6, d / 2 - 0.35 + lean, 1.6, 0.12, 0.7, 0.05), ...[-0.72, 0.72].map((s) => pipe(m.metal, [[x + s, 1.65, d / 2 + lean], [x + s, 7.6, d / 2]], 0.03)))
  }
  return items
}
export function slide(m, w, d) {
  const items = [block(m, '#3f8fb0', 0, 4, d - 4, w, 0.2, 3.4), block(m, '#e2b04a', -0.2, 8.6, d - 4.3, w + 0.4, 0.16, 4)]
  for (const x of [0, w - 0.3]) for (const z of [d - 4, d - 0.9]) items.push(box(m.wood, x, 0, z, 0.3, 8.6, 0.3))
  items.push(...[0, w - 0.14].map((x) => block(m, '#c8553d', x, 4.2, d - 3.7, 0.14, 1.6, 2.8)))
  for (let i = 0; i < 5; i++) items.push(box(m.wood, 0.3, 0.7 + i * 0.75, d - 0.7, w - 0.6, 0.14, 0.2))
  const run = d - 4
  const chute = [[0, 0.5], [0.12, 0.42], [0.55, 1.7], [0.92, 3.9], [1, 4.1]].map(([t, y]) => new THREE.Vector2(t * run, y))
  const curve = new THREE.SplineCurve(chute).getPoints(16)
  for (let i = 0; i < 16; i++) items.push(tint(beam(m.painted, [w / 2, curve[i].y, curve[i].x], [w / 2, curve[i + 1].y, curve[i + 1].x], w * 0.62, 0.1), '#e07a3e'), ...[-1, 1].map((s) => tint(beam(m.painted, [w / 2 + s * w * 0.31, curve[i].y + 0.22, curve[i].x], [w / 2 + s * w * 0.31, curve[i + 1].y + 0.22, curve[i + 1].x], 0.1, 0.5), '#c8553d')))
  return items
}
const sandpit = (m, w, d) => [
  ...[[0, 0, w, 0.4], [0, d - 0.4, w, 0.4], [0, 0.4, 0.4, d - 0.8], [w - 0.4, 0.4, 0.4, d - 0.8]].map(([x, z, a, b]) => box(m.wood, x, 0, z, a, 0.7, b, 0.05)), box(m.sand, 0.4, 0.06, 0.4, w - 0.8, 0.4, d - 0.8),
  turned(m.sand, w * 0.36, 0.44, d * 0.6, [[0.7, 0], [0.5, 0.35], [0, 0.6]], 1, 12), tint(turned(m.painted, w * 0.7, 0.44, d * 0.4, [[0.26, 0], [0.36, 0.55], [0.31, 0.55], [0.22, 0.05]], 1, 14), '#c8553d'), block(m, '#e2b04a', w * 0.5, 0.46, d * 0.24, 0.9, 0.05, 0.16),
]
const trampoline = (m, w) => {
  const r = w / 2
  const ring = tint(new THREE.Mesh(new THREE.TorusGeometry(r - 0.35, 0.2, 10, 40).rotateX(Math.PI / 2), m.painted), '#3f8fb0')
  ring.position.set(r, 2, -r)
  ring.castShadow = true
  return [ring, cylinder(m.black, r, 1.94, r, r - 0.5, 0.04), ...Array.from({ length: 6 }, (_, i) => cylinder(m.metal, r + Math.cos(i * 1.047) * (r - 0.4), 0, r + Math.sin(i * 1.047) * (r - 0.4), 0.08, 2))]
}

// ---- a kitchen garden ----

const CROPS = [
  (m, x, z, n) => [foliage(m.leaf, x, 0.35, z, 0.42, 44, 0.2, n, 0.55)], // lettuce and cabbage
  // Tomatoes on canes
  (m, x, z, n) => [beam(m.trunk, [x, 0, z], [x, 2.6, z], 0.05), foliage(m.leaf, x, 1.3, z, 0.42, 60, 0.13, n, 2.4), ...[0.8, 1.4, 1.9].map((y, i) => ball(m.car2, x + Math.cos(n + i * 2) * 0.34, y, z + Math.sin(n + i * 2) * 0.34, 0.11))],
  (m, x, z, n) => [foliage(m.leaf, x, 0.55, z, 0.4, 40, 0.11, n, 1.3)], // herbs
  (m, x, z, n) => [foliage(m.leaf, x, 0.7, z, 0.45, 54, 0.15, n, 1.2), ...[0, 1].map((i) => tint(turned(m.painted, x + 0.32 * (i ? 1 : -1), 0.5, z - 0.2, [[0, 0], [0.13, 0.08], [0.09, 0.42], [0, 0.48]], 1, 10), '#4d2a56'))], // aubergines
]
function raisedBed(m, w, d, n = 0) {
  const items = [...[[0, 0, w, 0.16], [0, d - 0.16, w, 0.16], [0, 0.16, 0.16, d - 0.32], [w - 0.16, 0.16, 0.16, d - 0.32]].map(([x, z, a, b]) => box(m.wood, x, 0, z, a, 1.1, b, 0.02)), box(m.soil, 0.16, 0.8, 0.16, w - 0.32, 0.14, d - 0.32)]
  const [nx, nz] = [Math.max(1, Math.round((w - 0.4) / 1)), Math.max(1, Math.round((d - 0.4) / 1.1))]
  const crops = []
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) crops.push(...CROPS[(n + (w > d ? Math.floor(i / 3) : Math.floor(k / 3))) % 4](m, 0.2 + ((i + 0.5) * (w - 0.4)) / nx, 0.2 + ((k + 0.5) * (d - 0.4)) / nz, i * 5 + k + n))
  return [...items, placed(crops, 0, 0, 0, 0.94)]
}
function greenhouse(m, w, d) {
  const items = [box(m.concrete, 0, 0, 0, w, 0.5, d)]
  const [high, peak] = [6, 8.2]
  for (const x of [0, w - 0.12]) for (let i = 0; i <= 3; i++) items.push(box(m.white, x, 0.5, (i * (d - 0.12)) / 3, 0.12, high - 0.5, 0.12))
  for (let i = 0; i <= 3; i++) for (const s of [0, w]) items.push(beam(m.white, [s, high, 0.06 + (i * (d - 0.12)) / 3], [w / 2, peak, 0.06 + (i * (d - 0.12)) / 3], 0.11))
  items.push(beam(m.white, [w / 2, peak, 0], [w / 2, peak, d], 0.13), ...[0, w].map((x) => beam(m.white, [x, high, 0], [x, high, d], 0.12)))
  for (const x of [0.04, w - 0.08]) items.push(box(m.railGlass, x, 0.5, 0, 0.04, high - 0.5, d))
  for (const s of [0, w]) items.push(beam(m.railGlass, [(s + w / 2) / 2, (high + peak) / 2, 0], [(s + w / 2) / 2, (high + peak) / 2, d], 0.01))
  items.push(placed(raisedBed(m, w * 0.36, d - 1, 1), 0.4, 0.5), placed(raisedBed(m, w * 0.36, d - 1, 3), w * 0.64 - 0.4, 0.5))
  return items
}
const wateringCan = (m, x, z) => [tint(cylinder(m.painted, x, 0, z, 0.35, 0.7), '#4a7c8c'), tint(beam(m.painted, [x + 0.3, 0.3, z], [x + 0.95, 0.9, z], 0.1), '#4a7c8c'), pipe(m.black, [[x - 0.32, 0.2, z], [x - 0.65, 0.5, z], [x - 0.3, 0.68, z]], 0.04)]

// ---- what each kind of yard is made of ----

const pots = (m, x, z, n) => (n % 3 === 2 ? topiary(m, x, z) : plant(m, x, z, n % 3 ? 0.8 : 1))
const shrub = (m, x, z, n) => [foliage(n % 3 ? m.leaf : m.flower, x, 0.72, z, 0.72 + pseudo(n) * 0.22, 150, 0.2, n)]


// `ground`: what lies on it. `things`: [name, how many at most], tried in turn. `edge`: what grows along the sides.
export const YARDS = {
  garden: { ground: 'lawn', things: [['tree', 1], ['jhoola', 1], ['bench', 1]], edge: 'shrubs' },
  lawn: { ground: 'lawn', things: [['bench', 1]], edge: 'hedge' },
  flowers: { ground: 'lawn', things: [['birdBath', 1], ['tree', 1], ['bench', 1]], edge: 'flowers' },
  zen: { ground: 'sand', things: [['rocks', 2], ['lantern', 1], ['bamboo', 3]], edge: 'none' },
  fountain: { ground: 'lawn', things: [['fountain', 1], ['topiary', 4]], edge: 'hedge' },
  palms: { ground: 'lawn', things: [['palm', 4]], edge: 'flowers' },
  vegetables: { ground: 'paving', things: [['greenhouse', 1], ['bed', 6]], edge: 'none' },
  patio: { ground: 'paving', things: [['patio', 1], ['firePit', 1], ['jhoola', 1], ['bench', 1]], edge: 'pots' },
  barbecue: { ground: 'paving', things: [['barbecue', 1], ['picnic', 1]], edge: 'pots' },
  play: { ground: 'lawn', things: [['slide', 1], ['swings', 1], ['trampoline', 1], ['sandpit', 1]], edge: 'none' },
  pool: { ground: 'paving', things: [['pool', 1], ['loungers', 1]], edge: 'pots' },
  paved: { ground: 'paving', things: [], edge: 'pots' },
  none: { ground: 'concrete', things: [], edge: 'none' },
  court: { ground: 'paving', things: [['tree', 1], ['fountain', 1], ['bench', 1]], edge: 'pots' }, // an open part in the middle of the house
}

const square = (sizes) => sizes.map((s) => [s, s])
// Sizes from large to small, where in the yard it likes to stand (across, and from the house outwards), and how it is made
const THINGS = {
  tree: [square([8.6, 7, 5.6]), [0.85, 0.8], (m, w) => [tree(m, w / 2, w / 2, w / 15.4)], 3],
  palm: [square([7.4, 6, 4.4, 3.2]), [0.5, 0.5], (m, w) => [palm(m, w / 2, w / 2, w / 14.8), ...roundBush(m, w / 2 + 0.7, w / 2 + 0.5, 0.4)], 1.6],
  jhoola: [[[7.4, 4.4]], [0.3, 0.9], jhoola], bench: [[[4.6, 2.2]], [0.5, 1], bench], birdBath: [[[2.6, 2.6]], [0.5, 0.5], (m, w) => [turned(m.base, w / 2, 0, w / 2, [[0.6, 0], [0.5, 0.2], [0.2, 0.5], [0.22, 2.1], [1, 2.6], [1.1, 2.8], [0.95, 2.76], [0, 2.5]]), cylinder(m.pond, w / 2, 2.62, w / 2, 0.96, 0.05)]],
  rocks: [[[6, 4.4], [4.6, 3.2], [3, 2]], [0.3, 0.5], rocks], lantern: [[[2.2, 2.2]], [0.7, 0.6], stoneLantern], bamboo: [[[5, 2.4], [3.4, 1.8], [2, 1.6]], [1, 1], bamboo],
  fountain: [square([8, 6.4, 5, 3.6, 2.5]), [0.5, 0.5], fountain], topiary: [[[1.8, 1.8]], [0, 0], (m) => topiary(m, 0.9, 0.9)],
  greenhouse: [[[8, 9], [7, 7]], [1, 1], greenhouse], bed: [[[8, 3.6], [6, 3], [4, 2.4], [2.6, 1.8]], [0.3, 0.5], raisedBed],
  patio: [square([9, 7.6, 6.4]), [0.4, 0.5], patio], firePit: [square([8.4]), [0.9, 0.5], firePit],
  barbecue: [[[9, 5], [7, 4.4], [5.4, 4]], [0.7, 1], barbecue], picnic: [[[6.4, 6.2], [5, 5.4]], [0.3, 0.4], picnicTable],
  slide: [[[3.6, 10.5], [3.2, 9]], [0.9, 0.5], slide], swings: [[[10, 6], [7, 5]], [0.3, 0.6], swings], trampoline: [square([7.4, 6]), [0.5, 0.5], trampoline], sandpit: [[[6, 5], [4, 3.4]], [0.5, 0.2], sandpit],
  pool: [[[34, 15], [28, 13], [24, 11], [20, 10], [16, 9], [13, 7.6], [10, 6.4], [8, 5]], [0.35, 0.45], pool], loungers: [[[7.4, 6.8]], [0.8, 0.3], loungers],
}

// Fill one piece of ground. `space` knows which parts must stay clear; `back` tells which way the house is.
export function fill(m, { x0, x1, z0, z1 }, style, space, back, used) {
  const items = []
  const [w, d] = [x1 - x0, z1 - z0]
  const { things, edge } = YARDS[style]
  for (const [name, few] of things) {
    // Bigger yards get more plants
    const many = ['tree', 'palm', 'rocks', 'bamboo', 'bed'].includes(name) ? Math.round(few * Math.max(1, (w * d) / 700)) : few
    const [sizes, [across, out], make, crown] = THINGS[name]
    const target = (n) => [x0 + w * (n % 2 ? 1 - across : across) + (n > 1 ? w * 0.25 * (n % 4 < 2 ? 1 : -1) : 0), z0 + d * (back ? out : 1 - out)]
    for (const [sw, sd] of sizes) {
      while ((used[name] ?? 0) < many) {
        const spot = space.near(sw, sd, target(used[name] ?? 0))
        if (!spot) break
        used[name] = (used[name] ?? 0) + 1
        items.push(placed(make(m, sw, sd, used[name]), spot.x, spot.z))
        // Under a tree there is still room for other things
        if (crown) space.trim([spot.x + sw / 2 - crown / 2, spot.x + sw / 2 + crown / 2, spot.z + sd / 2 - crown / 2, spot.z + sd / 2 + crown / 2])
      }
    }
  }
  if (style === 'vegetables' && space.free([x0 + 0.4, x0 + 1.8, z0 + 0.4, z0 + 1.4])) items.push(...wateringCan(m, x0 + 0.9, z0 + 0.9))
  if (edge === 'none' || Math.min(w, d) < 1.6) return items

  // Along the side away from the house first, then the two ends
  const far = back ? 1 : 0
  const step = { shrubs: 1.75, hedge: 1, flowers: 1, pots: w > 30 ? 6.5 : 4.6 }[edge]
  const deep = { shrubs: 1.6, hedge: 0.9, flowers: Math.min(1.9, d * 0.5), pots: 1.6 }[edge]
  const at = far ? z1 - deep - 0.1 : z0 + 0.15
  const runs = []
  const gather = (list, from, to, place) => {
    let start = null
    for (let v = from; v <= to + 0.01; v += step) {
      const open = v + step <= to + 0.01 && space.free(place(v))
      if (open && start === null) start = v
      if (!open && start !== null) { list.push([start, v]); start = null }
    }
  }
  gather(runs, x0 + 0.2, x1 - 0.2, (v) => [v, v + step, at, at + deep])
  let n = Math.round(x0)
  for (const [from, to] of runs) {
    space.keep([from, to, at, at + deep])
    if (edge === 'hedge') items.push(...hedge(m, from, 0, at, to - from, 1.5, deep))
    else if (edge === 'flowers') { if (to - from > 1.4) items.push(placed(flowerBed(m, to - from, deep), from, at)) }
    else for (let v = from + step / 2; v < to; v += step) items.push(...(edge === 'pots' ? pots : shrub)(m, v, at + deep / 2, ++n))
  }
  if (d > 6 && edge !== 'pots') for (const x of [x0 + 0.2, x1 - deep - 0.2]) {
    const ends = []
    gather(ends, z0 + deep + 0.6, z1 - deep - 0.6, (v) => [x, x + deep, v, v + step])
    for (const [from, to] of ends) {
      space.keep([x, x + deep, from, to])
      if (edge === 'hedge') items.push(...hedge(m, x, 0, from, deep, 1.5, to - from))
      else if (edge === 'flowers') { if (to - from > 1.4) items.push(placed(flowerBed(m, deep, to - from), x, from)) }
      else for (let v = from + step / 2; v < to; v += step) items.push(...shrub(m, x + deep / 2, v, ++n))
    }
  }
  return items
}
