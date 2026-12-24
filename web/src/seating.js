// Sofas, dining tables and television walls. Pieces have their backs at z = 0 and face +z.
import * as THREE from 'three'
import { buttoned } from './beds.js'
import { books, smallPlant } from './furniture.js'
import { ball, box, card, cutout, cylinder, drape, foliage, pillow, pipe, placed, turned } from './parts.js'

// A round bolster lying along x, or along z when it points `away`
const bolster = (material, x, y, z, radius, long, away) => {
  const mesh = turned(material, x, y, z, [[0, 0], [radius * 0.85, 0], [radius, 0.08], [radius, long - 0.08], [radius * 0.85, long], [0, long]], 1, 20)
  if (away) mesh.rotation.x = -Math.PI / 2
  else mesh.rotation.z = -Math.PI / 2
  return mesh
}
const seats = (length, each = 2.3) => Math.max(1, Math.round(length / each))

// ---- sofas ----

export const DEEP = { corner: 5.6, majlis: 2.9 } // others are 3 ft from back to front

const SOFAS = {
  modern(m, length) {
    const [deep, x0] = [3, -length / 2]
    const items = [
      ...[x0 + 0.2, -x0 - 0.35].flatMap((x) => [0.2, deep - 0.4].map((z) => box(m.brass, x, 0, z, 0.14, 0.42, 0.14))),
      box(m.fabric, x0, 0.4, 0, length, 0.75, deep, 0.1), box(m.fabric, x0, 0.6, 0, length, 2.05, 0.7, 0.2), box(m.fabric, x0, 0.6, 0, 0.62, 1.35, deep, 0.2), box(m.fabric, -x0 - 0.62, 0.6, 0, 0.62, 1.35, deep, 0.2),
    ]
    const count = seats(length - 1.24)
    const each = (length - 1.24) / count
    for (let i = 0; i < count; i++) {
      const x = x0 + 0.62 + (i + 0.5) * each
      items.push(box(m.fabricLight, x - each / 2 + 0.02, 1.1, 0.55, each - 0.04, 0.5, 2.42, 0.16), pillow(m.fabricLight, x, 1.5, 0.92, each - 0.05, 1.45, 0.66, 0.16))
    }
    items.push(pillow(m.accent, x0 + 1.25, 1.55, 1.42, 1.35, 1.2, 0.5, 0.3))
    if (length > 5) items.push(pillow(m.accent, -x0 - 1.25, 1.55, 1.42, 1.35, 1.2, 0.5, 0.3), pillow(m.linen, -x0 - 2.05, 1.55, 1.56, 1.15, 1, 0.45, 0.36), drape(m.soft, -x0 - 0.31, 1.98, 0.8, 0.6, 1.3, 0.5))
    return items
  },
  // One end runs forward to put your feet up
  corner(m, length) {
    const x = length / 2 - 2.9
    return [...SOFAS.modern(m, length), box(m.fabric, x, 0.4, 2.9, 2.9, 0.75, 2.7, 0.1), box(m.fabricLight, x + 0.05, 1.1, 2.85, 2.25, 0.5, 2.7, 0.16), box(m.fabric, length / 2 - 0.62, 0.6, 2.5, 0.62, 1.35, 3.1, 0.2),
      ...[x + 0.15, length / 2 - 0.35].map((a) => box(m.brass, a, 0, 5.2, 0.14, 0.42, 0.14)), drape(m.accent, x + 1.2, 1.63, 3.5, 1.3, 2.05, 0.5)]
  },
  // Buttoned leather with rolled arms
  chesterfield(m, length) {
    const half = length / 2
    const count = seats(length - 1.7)
    const each = (length - 1.7) / count
    return [
      ...[-half + 0.45, half - 0.45].flatMap((x) => [0.5, 2.6].map((z) => turned(m.walnut, x, 0, z, [[0, 0], [0.1, 0], [0.16, 0.18], [0.12, 0.42], [0, 0.42]], 1, 14))),
      box(m.leather, -half + 0.3, 0.4, 0.2, length - 0.6, 0.8, 2.65, 0.1), box(m.leather, -half + 0.4, 0.7, 0.1, length - 0.8, 1.95, 0.5, 0.15), ...buttoned(m.leather, -half + 0.75, 1.55, 0.58, length - 1.5, 1.1, 0.5), bolster(m.leather, -half + 0.05, 2.62, 0.4, 0.33, length - 0.1),
      ...[-half + 0.3, half - 0.85].map((x) => box(m.leather, x, 0.6, 0.15, 0.55, 2, 2.6, 0.12)), ...[-half + 0.45, half - 0.45].flatMap((x) => [bolster(m.leather, x, 2.55, 0.15, 0.33, 2.75, true), ball(m.brass, x, 2.55, 2.92, 0.07)]),
      ...Array.from({ length: count }, (_, i) => box(m.leather, -half + 0.87 + i * each, 1.15, 0.72, each - 0.04, 0.5, 2.1, 0.19)), pillow(m.accent, -half + 1.55, 1.6, 1.3, 1.25, 1.1, 0.45, 0.34), ...(length > 5 ? [pillow(m.linen, half - 1.55, 1.6, 1.3, 1.25, 1.1, 0.45, 0.34)] : []),
    ]
  },
  // A carved wooden frame with a raised top rail
  carved(m, length) {
    const h = length / 2
    const shape = (w, low, by) => {
      const s = new THREE.Shape()
      s.moveTo(-w, low).lineTo(-w, 2.45 - by).bezierCurveTo(-w, 3.15 - by, -h * 0.55, 2.65 - by, -h * 0.4, 3.1 - by).bezierCurveTo(-h * 0.2, 3.7 - by, h * 0.2, 3.7 - by, h * 0.4, 3.1 - by).bezierCurveTo(h * 0.55, 2.65 - by, w, 3.15 - by, w, 2.45 - by).lineTo(w, low).closePath()
      return s
    }
    const apron = new THREE.Shape()
    apron.moveTo(-h, 1.15).lineTo(h, 1.15).lineTo(h, 0.7).bezierCurveTo(h * 0.5, 0.9, h * 0.25, 0.4, 0, 0.45).bezierCurveTo(-h * 0.25, 0.4, -h * 0.5, 0.9, -h, 0.7).closePath()
    const flower = (y, z, size) => [ball(m.brass, 0, y, z, 0.13 * size), ...Array.from({ length: 6 }, (_, i) => ball(m.brass, Math.cos(i * 1.047) * 0.22 * size, y + Math.sin(i * 1.047) * 0.22 * size, z - 0.03, 0.1 * size))]
    const items = [cutout(m.walnut, shape(h, 0.9, 0), 0, 0, 0.08, 0.3, 0.05), cutout(m.accent, shape(h - 0.24, 1, 0.26), 0, 0, 0.3, 0.32, 0.09), ...flower(3.22, 0.42, 1), cutout(m.walnut, apron, 0, 0, 2.6, 0.2, 0.04), ...flower(0.8, 2.82, 0.7), box(m.accent, -h + 0.14, 1.1, 0.35, length - 0.28, 0.55, 2.35, 0.2)]
    for (const x of [-h + 0.14, h - 0.14]) {
      for (const z of [0.25, 2.65]) items.push(turned(m.walnut, x, 0, z, [[0, 0], [0.12, 0], [0.17, 0.1], [0.08, 0.32], [0.13, 0.65], [0.2, 0.9], [0.2, 1.1], [0, 1.1]], 1, 16))
      items.push(pipe(m.walnut, [[x, 1.1, 2.62], [x, 1.7, 2.8], [x, 2.05, 2.55], [x, 2, 1.5], [x, 2.35, 0.35]], 0.12), box(m.accent, x - 0.13, 2.08, 1, 0.26, 0.16, 1.2, 0.07))
    }
    items.push(pillow(m.soft, -h + 1.05, 1.62, 1.15, 1.25, 1.1, 0.42, 0.3), ...(length > 5 ? [pillow(m.soft, h - 1.05, 1.62, 1.15, 1.25, 1.1, 0.42, 0.3), bolster(m.linen, -0.75, 1.85, 1.15, 0.26, 1.5)] : []))
    return items
  },
  // Cushions on the floor, as in a baithak
  majlis(m, length) {
    const count = seats(length, 2.4)
    const each = length / count
    const items = [box(m.accent, -length / 2, 0.02, 0.05, length, 0.6, 2.8, 0.12), box(m.soft, -length / 2 + 0.06, 0.6, 0.75, length - 0.12, 0.05, 1.95, 0.02)]
    for (let i = 0; i < count; i++) {
      const x = -length / 2 + i * each
      items.push(box(m.accent, x + 0.03, 0.6, 0.05, each - 0.06, 1.35, 0.62, 0.16), box(m.soft, x + 0.03, 1.02, 0.62, each - 0.06, 0.5, 0.07, 0.03))
      if (i) items.push(bolster(m.linen, x, 0.86, 0.72, 0.24, 1.5, true))
    }
    return items
  },
}
export const sofa = (m, length, kind = 'modern') => SOFAS[kind](m, length)

// ---- dining tables ----

const chair = (m, seat = m.fabricLight, leg = m.black) => [
  box(seat, -0.75, 1.42, -0.1, 1.5, 0.26, 1.5, 0.1), box(seat, -0.75, 1.55, -0.2, 1.5, 1.75, 0.2, 0.09), ...[[-0.66, -0.1], [0.56, -0.1], [-0.66, 1.2], [0.56, 1.2]].map(([a, b]) => box(leg, a, 0, b, 0.1, 1.44, 0.1)),
]
const woodenChair = (m) => [
  box(m.wood, -0.75, 1.42, -0.1, 1.5, 0.14, 1.5, 0.04), box(m.soft, -0.66, 1.55, 0, 1.32, 0.12, 1.3, 0.06), ...[-0.72, 0.6].map((x) => box(m.wood, x, 0, -0.18, 0.13, 3.3, 0.13, 0.03)), ...[-0.72, 0.6].map((x) => box(m.wood, x, 0, 1.24, 0.13, 1.44, 0.13, 0.03)),
  ...[1.95, 2.45, 2.95].map((y) => box(m.wood, -0.62, y, -0.16, 1.24, 0.26, 0.08, 0.03)),
]
const plates = (m) => [cylinder(m.ceramic, 0, 2.53, 0, 0.42, 0.035), cylinder(m.ceramic, 0, 2.56, 0, 0.27, 0.03), box(m.metal, 0.5, 2.535, -0.3, 0.05, 0.02, 0.6), cylinder(m.railGlass, 0.5, 2.53, 0.5, 0.11, 0.4)]

// The table itself, where people sit as [x, z, turn], and what they sit on
const pairs = (length, out, ends = 0) => {
  const count = Math.max(1, Math.floor(length / 2.1))
  const along = Array.from({ length: count }, (_, i) => -length / 2 + ((i + 0.5) * length) / count).flatMap((x) => [[x, -out, 0], [x, out, Math.PI]])
  return ends ? [...along, [-ends, 0, -Math.PI / 2], [ends, 0, Math.PI / 2]] : along
}
const TABLES = {
  wood: (m, l) => [[
    box(m.wood, -l / 2, 2.36, -1.65, l, 0.17, 3.3, 0.06), ...[-1, 1].flatMap((s) => [box(m.brass, s * (l / 2 - 0.9) - 0.09, 0, -1.1, 0.18, 2.36, 0.18), box(m.brass, s * (l / 2 - 0.9) - 0.09, 0, 0.92, 0.18, 2.36, 0.18), box(m.brass, s * (l / 2 - 0.9) - 0.09, 0, -1.1, 0.18, 0.14, 2.2)]),
    box(m.soft, -l / 2 + 0.9, 2.535, -0.5, l - 1.8, 0.015, 1),
  ], pairs(l, 2.75), chair(m)],
  glass: (m, l) => [[
    box(m.stepGlass, -l / 2, 2.42, -1.7, l, 0.1, 3.4, 0.04), ...[-1, 1].flatMap((s) => [[-1.35, 1.35], [1.35, -1.35]].map(([a, b]) => pipe(m.metal, [[s * (l / 2 - 1.1), 0.05, a], [s * (l / 2 - 1.1), 1.2, (a + b) / 2], [s * (l / 2 - 1.1), 2.4, b]], 0.08))),
    pipe(m.metal, [[-l / 2 + 1.1, 1.2, 0], [l / 2 - 1.1, 1.2, 0]], 0.06),
  ], pairs(l, 2.75), chair(m, m.white, m.metal)],
  marble: (m, l) => [[
    box(m.stone, -l / 2, 2.34, -1.75, l, 0.2, 3.5, 0.05), ...(l > 5.5 ? [-l / 4, l / 4] : [0]).flatMap((x) => [cylinder(m.walnut, x, 0, 0, 0.85, 2.34), cylinder(m.brass, x, 0, 0, 0.9, 0.12), cylinder(m.brass, x, 2.2, 0, 0.9, 0.12)]),
  ], pairs(l, 2.8), chair(m, m.accent, m.brass)],
  round(m, l) {
    const [r, count] = [Math.min(l, 6) / 2, l > 5 ? 6 : 4]
    return [[turned(m.wood, 0, 2.36, 0, [[0, 0], [r - 0.12, 0], [r, 0.08], [r - 0.04, 0.17], [0, 0.17]], 1, 48), turned(m.wood, 0, 0, 0, [[0, 0], [1.05, 0], [1, 0.14], [0.35, 0.4], [0.28, 1.6], [0.6, 2.36], [0, 2.36]], 1, 32), cylinder(m.stone, 0, 2.55, 0, r * 0.42, 0.07)],
      Array.from({ length: count }, (_, i) => (i * 2 * Math.PI) / count + (count === 4 ? Math.PI / 4 : 0)).map((turn) => [Math.sin(turn) * (r + 1.15), -Math.cos(turn) * (r + 1.15), turn]), chair(m)]
  },
  oval(m, l) {
    const long = l - 2.6
    const top = turned(m.stone, 0, 2.36, 0, [[0, 0], [1.72, 0], [1.8, 0.08], [1.74, 0.17], [0, 0.17]], 1, 56)
    const foot = turned(m.brass, 0, 0, 0, [[0, 0], [0.95, 0], [0.9, 0.12], [0.4, 0.5], [0.34, 1.7], [0.8, 2.36], [0, 2.36]], 1, 36)
    top.scale.x = long / 3.6
    foot.scale.x = long / 4.4
    return [[top, foot], pairs(long - 1.4, 2.85, long / 2 + 1.1), chair(m, m.accent, m.brass)]
  },
  // A farmhouse table with benches
  bench(m, l) {
    const long = l - 2.6
    return [[
      ...[0, 1, 2, 3].map((i) => box(m.wood, -long / 2, 2.34, -1.6 + i * 0.8, long, 0.2, 0.78, 0.03)), ...[-1, 1].flatMap((s) => [box(m.walnut, s * (long / 2 - 0.8) - 0.15, 0, -1.3, 0.3, 0.24, 2.6, 0.05), box(m.walnut, s * (long / 2 - 0.8) - 0.15, 2.1, -1.3, 0.3, 0.24, 2.6, 0.05), box(m.walnut, s * (long / 2 - 0.8) - 0.12, 0.2, -0.25, 0.24, 2, 0.5, 0.05)]),
      box(m.walnut, -long / 2 + 0.7, 1, -0.12, long - 1.4, 0.3, 0.24, 0.03), ...[-1, 1].flatMap((s) => [box(m.wood, -long / 2 + 0.3, 1.36, s * 2.35 - 0.55, long - 0.6, 0.18, 1.1, 0.04), ...[-1, 1].map((k) => box(m.walnut, k * (long / 2 - 1) - 0.1, 0, s * 2.35 - 0.45, 0.2, 1.36, 0.9, 0.03)), box(m.soft, -long / 2 + 0.5, 1.54, s * 2.35 - 0.45, long - 1, 0.1, 0.9, 0.05)]),
    ], [[-long / 2 - 1.1, 0, -Math.PI / 2], [long / 2 + 1.1, 0, Math.PI / 2]], woodenChair(m)]
  },
}
// A laid table with its chairs and lamps, `length` feet long in all
export function diningSet(m, kind, length, H) {
  const [table, places, seat] = TABLES[kind](m, length)
  const items = [...table, turned(m.ceramic, 0, 2.6, 0, [[0, 0], [0.2, 0], [0.3, 0.3], [0.14, 0.62], [0.2, 0.74]]), foliage(m.flower, 0, 3.65, 0, 0.42, 46, 0.16, 5)]
  const extra = kind === 'bench' ? pairs(length - 3.4, 2.4) : []
  for (const [x, z, turn] of places) items.push(placed(seat.map((part) => part.clone()), x, z, turn))
  for (const [x, z, turn] of [...places, ...extra]) items.push(placed(plates(m), x - Math.sin(turn) * 1.6, z + Math.cos(turn) * 1.6, turn))
  if (kind === 'round') {
    // A ring of light
    const ring = (r, y) => [new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 10, 48).rotateX(Math.PI / 2), m.brass), new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 48).rotateX(Math.PI / 2), m.light)].map((mesh, i) => { mesh.position.y = y - i * 0.06; return mesh })
    items.push(...ring(1.4, 6.6), ...ring(0.85, 6.1), ...[0, 2.094, 4.189].map((turn) => pipe(m.brass, [[Math.cos(turn) * 1.4, 6.6, Math.sin(turn) * 1.4], [Math.cos(turn) * 0.05, H - 0.1, Math.sin(turn) * 0.05]], 0.015)))
  } else {
    const lamps = Math.max(1, Math.round(length / 3.4))
    items.push(cylinder(m.black, 0, 6.35, 0, 0.02, H - 6.35), box(m.brass, -length * 0.3, 6.3, -0.05, length * 0.6, 0.06, 0.1))
    for (let i = 0; i < lamps; i++) {
      const at = lamps === 1 ? 0 : -length * 0.28 + (i * length * 0.56) / (lamps - 1)
      items.push(cylinder(m.black, at, 5.9, 0, 0.018, 0.45), turned(m.lamp, at, 5.35, 0, [[0, 0], [0.26, 0.06], [0.36, 0.28], [0.26, 0.5], [0, 0.56]]))
    }
  }
  return items
}

// ---- television walls ----

const television = (m, tv, y, z) => [box(m.black, -tv / 2, y, z, tv, tv * 0.57, 0.13, 0.03), card(m.tv, -tv / 2 + 0.06, y + 0.06, z + 0.14, tv - 0.12, tv * 0.57 - 0.12)]
// Cupboards that float above a strip of light, with a sound bar and a few things on top
const lowUnit = (m, w, wood, top = m.stone) => {
  const count = Math.round(w / 1.8)
  return [box(wood, -w / 2, 0.55, 0.08, w, 1.05, 1.35, 0.04), box(top, -w / 2 - 0.02, 1.6, 0.06, w + 0.04, 0.08, 1.42, 0.02), box(m.light, -w / 2 + 0.1, 0.5, 0.5, w - 0.2, 0.03, 0.08), ...Array.from({ length: count }, (_, i) => box(wood, -w / 2 + (i * w) / count + 0.03, 0.6, 1.42, w / count - 0.06, 0.94, 0.05, 0.02)),
    box(m.black, -1.3, 1.68, 0.7, 2.6, 0.2, 0.3, 0.07), ...smallPlant(m, w / 2 - 0.5, 1.68, 0.7), turned(m.brass, -w / 2 + 0.5, 1.68, 0.7, [[0, 0], [0.2, 0], [0.1, 0.3], [0.24, 0.62], [0.12, 0.95], [0, 1]])]
}
const TV_WALLS = {
  // Stone behind the screen and upright strips of wood beside it
  panel(m, w, H) {
    const tv = Math.min(5, w - 1.6)
    const side = (w - tv) / 2 - 0.25
    const items = [box(m.stone, -w / 2, 0.02, 0, w, H - 0.7, 0.08), ...lowUnit(m, w, m.wood), ...television(m, tv, 2.55, 0.16)]
    for (const s of [-1, 1]) {
      items.push(box(m.light, s * (tv / 2 + 0.14) - 0.02, 1.75, 0.09, 0.05, H - 2.6, 0.04))
      for (let x = 0.12; x < side; x += 0.24) items.push(box(m.slat, s * (tv / 2 + 0.2 + x) - 0.06, 1.75, 0.08, 0.12, H - 2.5, 0.14))
    }
    return items
  },
  // Three tall slabs with brass between them, lit from both sides
  marble(m, w, H) {
    const tv = Math.min(5.4, w - 1.4)
    const [a, high] = [w / 2 - 0.55, H - 0.7]
    return [
      ...[-1, 0, 1].map((i) => box(m.stone, (i * 2 * a) / 3 - a / 3 + 0.02, 0.02, 0.06, (2 * a) / 3 - 0.04, high, 0.14)), ...[-a / 3, a / 3].map((x) => box(m.brass, x - 0.03, 0.02, 0.1, 0.06, high, 0.12)), box(m.brass, -a, high * 0.72, 0.1, a * 2, 0.05, 0.12),
      ...[-1, 1].flatMap((s) => [box(m.light, s * (a + 0.1) - 0.03, 0.1, 0.04, 0.06, high - 0.2, 0.05), ...[0.22, 0.4].map((x) => box(m.slat, s * (a + x) - 0.06, 0.02, 0, 0.12, high, 0.16))]), ...lowUnit(m, w - 1.4, m.white, m.brass), ...television(m, tv, 2.6, 0.24),
    ]
  },
  // Wood from wall to wall
  slats(m, w, H) {
    const tv = Math.min(5.4, w - 1.2)
    const high = H - 0.7
    const count = Math.round(w / 0.24)
    return [box(m.dark, -w / 2, 0.02, 0, w, high, 0.05), ...Array.from({ length: count }, (_, i) => box(m.slat, -w / 2 + (i * w) / count + 0.03, 0.02, 0.05, w / count - 0.09, high, 0.13)), box(m.stone, -w / 2, 0.02, 0.1, w, 1.9, 0.16), box(m.light, -w / 2, 1.94, 0.12, w, 0.05, 0.08), ...lowUnit(m, w * 0.8, m.black), ...television(m, tv, 2.75, 0.22), box(m.light, -tv / 2 + 0.1, 2.68, 0.2, tv - 0.2, 0.04, 0.05)]
  },
  // Books and ornaments on both sides of the screen
  shelves(m, w, H) {
    const tv = Math.min(5, w * 0.58)
    const [a, high] = [tv / 2 + 0.2, Math.min(H - 0.9, 8)]
    const wide = w / 2 - a
    const items = [box(m.accent, -a, 1.7, 0, a * 2, high - 1.7, 0.06), ...television(m, tv, 2.6, 0.14), box(m.white, -w / 2, 0, 0, w, 1.6, 1.3, 0.02), box(m.wood, -w / 2 - 0.02, 1.6, 0, w + 0.04, 0.1, 1.36, 0.02), box(m.white, -w / 2, high, 0, w, 0.16, 1.2, 0.02), box(m.light, -a, high - 0.05, 0.2, a * 2, 0.05, 0.08)]
    const doors = Math.round(w / 1.7)
    for (let i = 0; i < doors; i++) items.push(box(m.white, -w / 2 + (i * w) / doors + 0.03, 0.12, 1.3, w / doors - 0.06, 1.4, 0.06, 0.02), ball(m.brass, -w / 2 + ((i + (i % 2 ? 0.14 : 0.86)) * w) / doors, 1.2, 1.4, 0.05))
    for (const s of [-1, 1]) {
      const x = s < 0 ? -w / 2 : a
      items.push(box(m.wood, x, 1.7, 0, wide, high - 1.7, 0.05), ...[x, x + wide - 0.08].map((at) => box(m.white, at, 1.7, 0, 0.08, high - 1.7, 1.1)))
      const step = (high - 1.7) / 5
      for (let k = 0; k < 5; k++) {
        const y = 1.7 + k * step
        if (k) items.push(box(m.white, x, y - 0.04, 0, wide, 0.07, 1.08))
        items.push(box(m.light, x + 0.1, y + step - 0.09, 0.2, wide - 0.2, 0.03, 0.05))
        if (k % 3 === 1) items.push(...smallPlant(m, x + wide / 2, y + 0.04, 0.55))
        else items.push(...books(m, x + 0.12, wide - 0.2, y + 0.04, step, k * 17 + s * 5 + 40))
      }
    }
    return items
  },
  // An arched niche for the screen between two smaller ones
  arch(m, w, H) {
    const [tv, high] = [Math.min(4.8, w * 0.56), Math.min(H - 0.8, 8.6)]
    const plate = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, high], [-w / 2, high]].map(([x, y]) => new THREE.Vector2(x, y)))
    const hole = (x0, x1, low, top, rise) => {
      const path = new THREE.Path()
      path.moveTo(x0, low).lineTo(x0, top - rise).absellipse((x0 + x1) / 2, top - rise, (x1 - x0) / 2, rise, Math.PI, 0, true).lineTo(x1, low).closePath()
      plate.holes.push(path)
    }
    const a = tv / 2 + 0.35
    hole(-a, a, 1.75, high - 0.5, 1.5)
    const wide = w / 2 - a - 0.7
    const niches = wide > 0.7 ? [-1, 1].map((s) => (s < 0 ? -w / 2 + 0.35 : a + 0.35)) : []
    for (const x of niches) hole(x, x + wide, 1.75, high - 1, wide / 2)
    return [
      cutout(m.gypsum, plate, 0, 0, 0.05, 0.55), box(m.accent, -w / 2, 0, 0, w, high, 0.05), ...lowUnit(m, w - 0.6, m.wood).map((part) => { part.position.z -= 0.55; return part }), ...television(m, tv, 2.55, 0.1), box(m.light, -a + 0.1, 1.78, 0.12, a * 2 - 0.2, 0.05, 0.08),
      ...niches.flatMap((x) => [3.6, 5.2].flatMap((y, i) => [box(m.wood, x, y, 0.05, wide, 0.08, 0.5), turned(i ? m.brass : m.ceramic, x + wide / 2, y + 0.08, 0.32, [[0, 0], [0.15, 0], [0.24, 0.3], [0.1, 0.62], [0.14, 0.78], [0, 0.78]], 1, 18), box(m.light, x + 0.06, y - 0.05, 0.1, wide - 0.12, 0.04, 0.05)])),
    ]
  },
}
export const tvWall = (m, w, H, kind) => TV_WALLS[kind](m, w, H)
