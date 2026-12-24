// Gates, boundary walls and car canopies
import * as THREE from 'three'
import { ball, beam, box, cylinder, foliage, hedge, pipe, railing, turned } from './parts.js'

export const GATE = 4.6

// A flat spiral, for wrought iron
const scroll = (m, x, y, z, size, way = 1) => pipe(m.steel, Array.from({ length: 15 }, (_, i) => {
  const [turn, r] = [i * 0.62, size * (1 - i / 17)]
  return [x + way * Math.cos(turn) * r, y + Math.sin(turn) * r, z]
}), 0.035)

// One leaf of a gate from a to b. All of them stand between z = 0.1 and 0.3.
const LEAVES = {
  bars(m, a, b) {
    const items = [box(m.steel, a, GATE * 0.42, 0.14, b - a, 0.12, 0.1)]
    const count = Math.max(2, Math.round((b - a) / 0.42))
    for (let i = 1; i < count; i++) {
      const x = a + ((b - a) * i) / count
      items.push(cylinder(m.steel, x, 0.2, 0.19, 0.035, GATE + 0.35), turned(m.brass, x, GATE + 0.5, 0.19, [[0.07, 0], [0.09, 0.12], [0, 0.42]], 1, 8))
    }
    return items
  },
  // Pressed steel sheets with raised fields
  panels(m, a, b) {
    const items = [box(m.windows, a + 0.05, 0.2, 0.17, b - a - 0.1, GATE - 0.1, 0.06)]
    const across = Math.max(1, Math.round((b - a - 0.3) / 2.4))
    const w = (b - a - 0.3) / across
    for (let i = 0; i < across; i++) for (const [y, h] of [[0.42, 2.35], [2.95, GATE - 3.15]]) {
      const x = a + 0.15 + i * w
      items.push(box(m.steel, x + 0.12, y, 0.1, w - 0.24, h, 0.2, 0.05), box(m.brass, x + w / 2 - 0.28, y + h / 2 - 0.28, 0.08, 0.56, 0.56, 0.24, 0.05))
    }
    return items
  },
  slats(m, a, b) {
    const items = []
    for (let y = 0.45; y < GATE - 0.1; y += 0.34) items.push(box(m.slat, a + 0.1, y, 0.16, b - a - 0.2, 0.22, 0.06))
    return items
  },
  wood(m, a, b) {
    const items = [box(m.brass, a + 0.16, GATE * 0.55, 0.1, b - a - 0.32, 0.12, 0.04)]
    const count = Math.max(2, Math.round((b - a - 0.3) / 0.42))
    for (let i = 0; i < count; i++) items.push(box(m.walnut, a + 0.16 + ((b - a - 0.32) * i) / count, 0.3, 0.16, (b - a - 0.32) / count - 0.03, GATE - 0.15, 0.07, 0.02))
    return items
  },
  // A sheet with a pattern cut out by laser
  laser: (m, a, b) => [box(m.laser, a + 0.14, 0.3, 0.16, b - a - 0.28, GATE - 0.3, 0.05), box(m.steel, a + 0.14, 0.3, 0.22, b - a - 0.28, 0.9, 0.04)],
  // Wrought iron with scrolls and gold points, rising towards the middle of the gate
  royal(m, a, b, rise) {
    const items = [box(m.steel, a, 1.35, 0.14, b - a, 0.1, 0.1), box(m.steel, a, 3.1, 0.14, b - a, 0.1, 0.1), box(m.brass, a + 0.1, 1.45, 0.13, b - a - 0.2, 0.05, 0.12)]
    const count = Math.max(2, Math.round((b - a) / 0.46))
    const high = (x) => GATE + 0.3 + 1.1 * Math.sin((((rise > 0 ? x - a : b - x) / (b - a)) * Math.PI) / 2)
    for (let i = 1; i < count; i++) {
      const x = a + ((b - a) * i) / count
      items.push(cylinder(m.steel, x, 0.2, 0.19, 0.04, high(x) - 0.2), turned(m.brass, x, high(x), 0.19, [[0.05, 0], [0.12, 0.12], [0.05, 0.2], [0.03, 0.26], [0, 0.55]], 1, 8))
    }
    items.push(pipe(m.steel, Array.from({ length: 7 }, (_, i) => a + ((b - a) * i) / 6).map((x) => [x, high(x) - 0.35, 0.19]), 0.05))
    const size = Math.min(0.52, (b - a) / 5)
    const mid = (a + b) / 2
    items.push(...[-1, 1].flatMap((way) => [scroll(m, mid + way * size, 2.25, 0.14, size, way), scroll(m, mid + way * size * 0.9, 0.8, 0.14, size * 0.7, way)]), ball(m.brass, mid, 2.25, 0.14, 0.14))
    return items
  },
}

export function gate(m, kind, x0, x1) {
  const frame = kind === 'wood' ? m.walnut : m.steel
  const leaves = x1 - x0 > 5 ? 2 : 1
  const w = (x1 - x0) / leaves
  return Array.from({ length: leaves }, (_, i) => {
    const [a, b] = [x0 + i * w + 0.05, x0 + (i + 1) * w - 0.05]
    const items = [...[a, b - 0.16].map((x) => box(frame, x, 0.15, 0.12, 0.16, GATE, 0.14)), ...(kind === 'royal' ? [0.15] : [0.15, GATE]).map((y) => box(frame, a, y, 0.12, b - a, 0.16, 0.14)), ...LEAVES[kind](m, a, b, i === leaves - 1 && leaves > 1 ? -1 : 1)]
    // Handle and lock at the meeting edge
    const lock = i ? a + 0.24 : b - 0.24
    return [...items, box(m.brass, lock - 0.05, 2.1, 0.04, 0.1, 0.7, 0.08, 0.03)]
  }).flat()
}

const BODY = { plain: 'front', stone: 'ledge', brick: 'brick', jali: 'front', railings: 'front', hedge: 'front' }
export const pillar = (m, kind, x) => [box(m[BODY[kind]], x - 0.5, 0, -0.04, 1, 5.3, 1), box(m.trim, x - 0.62, 5.3, -0.16, 1.24, 0.22, 1.24), box(m.trim, x - 0.42, 5.52, 0.04, 0.84, 0.12, 0.84), ball(m.lamp, x, 5.98, 0.46, 0.36)]

// A boundary wall along x, half a foot thick. Around the back it is higher, and always one you can't see through.
export function boundary(m, kind, long, high = 4.6, back = false) {
  if (back && kind !== 'stone' && kind !== 'brick') return [box(m.wall, 0, 0, 0, long, high, 0.5), box(m.trim, 0, high, -0.04, long, 0.18, 0.58)]
  const coping = (y) => box(m.trim, 0, y, -0.08, long, 0.2, 0.66)
  const cells = Math.max(1, Math.round(long / 6))
  const w = long / cells
  if (kind === 'stone') return [box(m.ledge, 0, 0, 0, long, high, 0.5), coping(high)]
  if (kind === 'brick') {
    const items = [box(m.brick, 0, 0, 0, long, high, 0.5), coping(high)]
    if (!back) for (let x = 0.5; x < long - 0.4; x += 0.8) for (const [y, by] of [[high - 1.2, 0], [high - 0.75, 0.4]]) if (x + by < long - 0.4) items.push(box(m.shade, x + by, y, -0.01, 0.3, 0.28, 0.52))
    return items
  }
  if (kind === 'jali') {
    return [box(m.front, 0, 0, 0, long, 1.5, 0.5), box(m.trim, 0, 1.5, -0.05, long, 0.14, 0.6), ...railing(m, 'jali', [0.1, 1.6, 0.25], [long - 0.1, 1.6, 0.25], { high: high - 1.6, hand: m.trim, post: m.trim })]
  }
  if (kind === 'railings') {
    const items = [box(m.front, 0, 0, 0, long, 1.9, 0.5), box(m.trim, 0, 1.9, -0.05, long, 0.16, 0.6)]
    const count = Math.max(1, Math.round((long - 0.3) / 0.42))
    for (let i = 0; i <= count; i++) {
      const x = 0.15 + ((long - 0.3) * i) / count
      items.push(cylinder(m.steel, x, 2, 0.25, 0.035, high - 1.9), turned(m.brass, x, high + 0.1, 0.25, [[0.06, 0], [0.09, 0.1], [0, 0.4]], 1, 8))
    }
    return [...items, ...[2.35, high - 0.35].map((y) => box(m.steel, 0, y, 0.2, long, 0.1, 0.1))]
  }
  if (kind === 'hedge') return [box(m.front, 0, 0, 0, long, 0.7, 0.5), ...hedge(m, 0.05, 0.6, -0.25, long - 0.1, high - 0.6, 1, 0.26)]
  // Plastered, with flush panels and a light over each
  const items = [box(m.front, 0, 0, 0.04, long, high, 0.42), box(m.trim, 0, 0, 0, long, 0.55, 0.5), coping(high)]
  for (let i = 0; i < cells; i++) {
    items.push(box(m.trim, i * w + 0.12, 0.55, 0, 0.5, high - 0.55, 0.5))
    if (w > 3) items.push(box(m.black, (i + 0.5) * w - 0.35, high - 0.85, -0.04, 0.7, 0.26, 0.12), box(m.light, (i + 0.5) * w - 0.3, high - 0.89, -0.03, 0.6, 0.04, 0.1))
  }
  return [...items, box(m.trim, long - 0.5, 0.55, 0, 0.5, high - 0.55, 0.5)]
}

// ---- roofs over the cars: from x = 0 to w, and z = 0 (the street) to d ----
// `y` is how high the posts are, and `room` how much space there is above them, below a balcony.
// Cloth stretched between points of different heights
function sail(m, x0, x1, d, y, room, flip) {
  const geometry = new THREE.PlaneGeometry(1, 1, 24, 24)
  const p = geometry.attributes.position
  const [low, high] = [y - 0.3, y + Math.min(room, 2.2)]
  for (let i = 0; i < p.count; i++) {
    const [s, t] = [p.getX(i) + 0.5, p.getY(i) + 0.5]
    // The edges curve inwards between the corners
    const [a, b] = [s + (0.5 - s) * 0.22 * Math.sin(Math.PI * t), t + (0.5 - t) * 0.22 * Math.sin(Math.PI * s)]
    const corner = flip ? (1 - a) * b + a * (1 - b) : (1 - a) * (1 - b) + a * b
    p.setXYZ(i, x0 + (x1 - x0) * a, low + (high - low) * corner, -d * b)
  }
  const { uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * d)
  geometry.computeVertexNormals()
  const cloth = new THREE.Mesh(geometry, m.canvas)
  cloth.castShadow = cloth.receiveShadow = true
  const items = [cloth]
  for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const [x, z] = [x0 + (x1 - x0) * s, d * t]
    const top = (flip ? s !== t : s === t) ? high : low
    items.push(beam(m.steel, [x, 0, z], [x, top + 0.2, z], 0.26), ball(m.metal, x, top, z, 0.2))
  }
  return items
}

export const CANOPIES = {
  // An insulated metal roof with lights underneath
  steel(m, w, d, y) {
    const posts = Math.max(1, Math.round(w / 13))
    const items = [box(m.steel, 0, y, 0, w, 0.62, 0.3), box(m.steel, 0, y, d - 0.3, w, 0.62, 0.3), ...[0, w - 0.3].map((x) => box(m.steel, x, y, 0.3, 0.3, 0.62, d - 0.6)), box(m.gypsum, 0.3, y + 0.12, 0.3, w - 0.6, 0.05, d - 0.6), box(m.sheet, 0.1, y + 0.62, 0.1, w - 0.2, 0.08, d - 0.2)]
    for (let i = 0; i <= posts; i++) items.push(...[0, d - 0.36].map((z) => box(m.steel, ((w - 0.36) * i) / posts, 0, z, 0.36, y, 0.36)))
    for (let i = 0; i < posts * 2; i++) for (const t of [0.3, 0.7]) items.push(cylinder(m.light, ((i + 0.5) * w) / (posts * 2), y + 0.09, d * t, 0.24, 0.04))
    return items
  },
  fabric(m, w, d, y, room) {
    const count = Math.max(1, Math.round(w / 13))
    return Array.from({ length: count }, (_, i) => sail(m, 0.2 + ((w - 0.4) * i) / count, 0.2 + ((w - 0.4) * (i + 1)) / count - (i < count - 1 ? 0.3 : 0), d, y, room, i % 2)).flat()
  },
  // Timber beams with a climbing plant
  wood(m, w, d, y) {
    const posts = Math.max(1, Math.round(w / 12))
    const items = [0, d - 0.5].map((z) => box(m.walnut, -0.4, y, z, w + 0.8, 0.7, 0.5))
    for (let i = 0; i <= posts; i++) items.push(...[0, d - 0.5].map((z) => box(m.walnut, ((w - 0.5) * i) / posts, 0, z, 0.5, y, 0.5)), ...[0, d - 0.5].map((z) => box(m.concrete, ((w - 0.5) * i) / posts - 0.15, 0, z - 0.15, 0.8, 0.7, 0.8)))
    for (let x = 0; x < w; x += 0.9) items.push(box(m.walnut, x, y + 0.7, -0.7, 0.2, 0.45, d + 1.2))
    for (let i = 0; i < 16; i++) items.push(foliage(i % 3 ? m.leaf : m.flower, 0.3 + (i % 5) * 0.55, y + 1.2 + (i % 2) * 0.25, 0.4 + (i / 16) * (d - 1), 0.8, 90, 0.19, i * 7, 0.55))
    return [...items, foliage(m.leaf, 0.25, 5.4, 0.3, 0.6, 130, 0.17, 3, 5)]
  },
  glass(m, w, d, y) {
    const posts = Math.max(1, Math.round(w / 12))
    const panes = Math.max(2, Math.round(w / 4))
    const items = [0, d - 0.25].map((z) => box(m.steel, 0, y, z, w, 0.4, 0.25))
    for (let i = 0; i <= posts; i++) items.push(...[0.1, d - 0.4].map((z) => cylinder(m.steel, 0.2 + ((w - 0.4) * i) / posts, 0, z + 0.15, 0.16, y)))
    for (let i = 0; i <= panes; i++) items.push(box(m.steel, ((w - 0.14) * i) / panes, y + 0.4, 0, 0.14, 0.3, d))
    for (let i = 0; i < panes; i++) items.push(box(m.stepGlass, (w * i) / panes + 0.08, y + 0.72, -0.3, w / panes - 0.12, 0.08, d + 0.4))
    return items
  },
  // Bent sheets on arched ribs
  curved(m, w, d, y, room) {
    const spans = Math.max(1, Math.round(w / 14))
    const wide = w / spans
    const rise = Math.max(Math.min(wide * 0.2, 2.6, room), 0.5)
    const r = (wide * wide) / 8 / rise + rise / 2
    const half = Math.asin(wide / 2 / r)
    const items = []
    for (let s = 0; s < spans; s++) {
      const mid = (s + 0.5) * wide
      const at = (t, by = 0) => [mid + Math.sin(half * t) * (r + by), y + rise - r + Math.cos(half * t) * (r + by)]
      const steps = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]
      for (let i = 0, count = Math.max(2, Math.round(d / 3.4)); i <= count; i++) items.push(pipe(m.steel, steps.map((t) => [...at(t), (d * i) / count]), 0.09))
      const sheet = new THREE.CylinderGeometry(r + 0.12, r + 0.12, d + 0.8, 26, 1, true, -half * 1.05, half * 2.1).rotateX(-Math.PI / 2)
      const mesh = new THREE.Mesh(sheet, m.bronzeSheet)
      mesh.position.set(mid, y + rise - r, -d / 2)
      mesh.castShadow = true
      items.push(mesh)
    }
    for (let s = 0; s <= spans; s++) {
      const x = Math.min(Math.max(s * wide, 0.15), w - 0.15)
      items.push(box(m.steel, x - 0.12, y - 0.15, 0, 0.24, 0.3, d), ...[0.2, d - 0.2].map((z) => cylinder(m.steel, x, 0, z, 0.17, y)))
    }
    return items
  },
}
