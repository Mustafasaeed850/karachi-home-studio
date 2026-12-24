// Beds, wardrobes and the things that belong in children's rooms. Beds have their heads at z = 0.
import * as THREE from 'three'
import { hanging, smallPlant } from './furniture.js'
import { ball, beam, block, box, cutout, cylinder, drape, pillow, pipe, placed, pseudo, turned } from './parts.js'

// Deep-buttoned upholstery: a padded sheet pulled in along crossing folds, with a button wherever they meet
export function buttoned(material, x, y, z, w, h, size = 0.62) {
  const [nx, ny] = [Math.max(1, Math.round(w / size)), Math.max(1, Math.round(h / size))]
  const sheet = new THREE.PlaneGeometry(w, h, nx * 6, ny * 6)
  const { position: p, uv } = sheet.attributes
  for (let i = 0; i < p.count; i++) {
    const [a, b] = [(p.getX(i) / w + 0.5) * nx, (p.getY(i) / h + 0.5) * ny]
    p.setZ(i, 0.17 * Math.sqrt(Math.abs(Math.sin(Math.PI * (a + b)) * Math.sin(Math.PI * (a - b)))))
    uv.setXY(i, p.getX(i), p.getY(i))
  }
  sheet.computeVertexNormals()
  const mesh = new THREE.Mesh(sheet, material)
  mesh.position.set(x + w / 2, y + h / 2, -z)
  mesh.rotation.y = Math.PI
  mesh.castShadow = mesh.receiveShadow = true
  const buttons = []
  for (let i = 0; i < 2 * nx; i++) for (let j = i % 2; j < 2 * ny; j += 2) if (i && j) buttons.push(ball(material, x + (i * w) / nx / 2, y + (j * h) / ny / 2, z + 0.02, 0.05))
  return [mesh, ...buttons]
}

// Mattress, covers and pillows, lying `low` feet up. Wide beds have pillows for two.
function bedding(m, w, { low = 0.9, drop = 0.85, cover = m.accent, throws = m.soft } = {}) {
  const sides = w > 4.8 ? [-w / 4, w / 4] : [0]
  const each = w / sides.length
  return [
    box(m.linen, -w / 2 + 0.05, low, 0.48, w - 0.1, 0.8, 6.5, 0.2), drape(cover, 0, low + 0.88, 2.7, w + 0.02, 4.33, drop), box(m.linen, -w / 2 - 0.06, low + 0.25, 2.35, w + 0.12, 0.7, 0.72, 0.16),
    drape(throws, 0, low + 0.94, 5.3, w + 0.1, 1.2, 0.02),
    ...sides.flatMap((x) => [pillow(m.linen, x, low + 0.7, 0.86, each - 0.25, 1.35, 0.55, 0.32), pillow(cover, x, low + 0.7, 1.3, each - 0.75, 1.15, 0.5, 0.42)]), pillow(throws, 0, low + 0.72, 1.72, Math.min(1.7, w - 1.6), 0.85, 0.42, 0.5),
  ]
}
const frame = (m, w, material) => [
  box(material, -w / 2, 0.35, 0.45, w, 0.55, 6.6, 0.05), ...[[-w / 2 + 0.1, 0.7], [w / 2 - 0.3, 0.7], [-w / 2 + 0.1, 6.7], [w / 2 - 0.3, 6.7]].map(([x, z]) => box(m.dark, x, 0, z, 0.2, 0.36, 0.2)),
]
// Small bulbs on a wire that sags between two points
const bulbs = (m, [x0, y0, z0], [x1, y1, z1], count) => Array.from({ length: count }, (_, i) => {
  const t = (i + 0.5) / count
  return ball(m.lamp, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI * 3) ** 2 * 0.2, z0 + (z1 - z0) * t, 0.055)
})

// How high each bed reaches at the head, so pictures can hang above it
export const HEADS = { upholstered: 4.3, tufted: 5.2, wooden: 4.9, platform: 3.4, arched: 4.9, car: 3.8 }

export const BEDS = {
  // Upright padded panels
  upholstered(m, w) {
    const pad = (w + 0.9) / 7
    return [box(m.walnut, -w / 2 - 0.5, 0.2, 0, w + 1, 4.1, 0.12, 0.04), ...Array.from({ length: 7 }, (_, i) => box(m.fabric, -w / 2 - 0.45 + i * pad + 0.012, 0.4, 0.1, pad - 0.024, 3.8, 0.4, 0.15)), ...frame(m, w, m.walnut), ...bedding(m, w)]
  },
  // A tall buttoned headboard with wings
  tufted: (m, w) => [
    box(m.accent, -w / 2 - 0.42, 0.3, 0, w + 0.84, 4.8, 0.3, 0.1), ...buttoned(m.accent, -w / 2 - 0.2, 1.3, 0.3, w + 0.4, 3.6), box(m.accent, -w / 2 - 0.42, 4.85, 0, w + 0.84, 0.3, 0.5, 0.12),
    ...[-w / 2 - 0.45, w / 2 + 0.17].map((x) => box(m.accent, x, 0.3, 0, 0.28, 4.8, 1.2, 0.12)), ...frame(m, w, m.accent), ...bedding(m, w, { cover: m.linen, throws: m.accent }),
  ],
  // Carved posts and raised panels, as made in Chiniot
  wooden(m, w) {
    const half = w / 2 + 0.2
    const post = (x, z, high) => [box(m.walnut, x - 0.17, 0, z, 0.34, high - 0.5, 0.34, 0.05), turned(m.walnut, x, high - 0.5, z + 0.17, [[0.2, 0], [0.24, 0.08], [0.12, 0.18], [0.2, 0.36], [0.16, 0.5], [0, 0.6]])]
    const board = (z, low, high, count) => [
      box(m.walnut, -half, low, z + 0.06, half * 2, high - low, 0.14), box(m.walnut, -half, high - 0.02, z + 0.02, half * 2, 0.22, 0.28, 0.08), box(m.walnut, -half, low, z + 0.02, half * 2, 0.2, 0.24, 0.05),
      ...Array.from({ length: count }, (_, i) => {
        const each = (half * 2 - 0.4) / count
        return [box(m.walnut, -half + 0.3 + i * each, low + 0.36, z + 0.16, each - 0.2, high - low - 0.56, 0.1, 0.05), box(m.wood, -half + 0.46 + i * each, low + 0.52, z + 0.22, each - 0.52, high - low - 0.88, 0.08, 0.04)]
      }).flat(),
    ]
    const crest = new THREE.Shape()
    crest.moveTo(-half * 0.8, 0).bezierCurveTo(-half * 0.6, 0.1, -half * 0.45, 0.75, 0, 0.78).bezierCurveTo(half * 0.45, 0.75, half * 0.6, 0.1, half * 0.8, 0).closePath()
    return [
      ...[-half, half].flatMap((x) => [...post(x, 0, 4.7), ...post(x, 7.1, 2.4)]), ...board(0, 0.6, 3.9, 3), cutout(m.walnut, crest, 0, 4.08, 0.08, 0.2, 0.04), turned(m.wood, 0, 4.42, 0.3, [[0, 0], [0.2, 0.03], [0.24, 0.1], [0, 0.22]]),
      ...board(7.1, 0.35, 1.8, 3), ...[-half + 0.02, half - 0.18].map((x) => box(m.walnut, x, 0.4, 0.3, 0.16, 0.62, 6.9, 0.04)), ...bedding(m, w, { drop: 0.3 }),
    ]
  },
  // Low and wide, floating on a hidden light
  platform: (m, w) => [
    box(m.dark, -w / 2 + 0.3, 0, 0.6, w - 0.6, 0.4, 5.6), box(m.light, -w / 2 + 0.22, 0.33, 0.52, w - 0.44, 0.05, 5.8), box(m.walnut, -w / 2 - 0.5, 0.4, 0, w + 1, 0.3, 7.6, 0.03),
    box(m.walnut, -w / 2 - 0.5, 0.7, 0, w + 1, 2.4, 0.14, 0.02), ...[-w / 4, w / 4].map((x) => box(m.fabric, x - w / 4 + 0.08, 1.1, 0.14, w / 2 - 0.16, 1.9, 0.34, 0.14)), box(m.light, -w / 2 - 0.4, 3.1, 0.03, w + 0.8, 0.05, 0.06), ...bedding(m, w, { low: 0.68, drop: 0.5 }),
  ],
  // A four-poster with sheer curtains. Children get lights and a teddy bear.
  canopy(m, w, kid) {
    const [half, high, wood] = [w / 2 + 0.12, 6.9, kid ? m.white : m.walnut]
    const items = [box(wood, -half, 0.4, 0.05, w + 0.24, 0.5, 6.7, 0.05), box(wood, -half, 0.4, 0, w + 0.24, 3.4, 0.16, 0.05), turned(wood, 0, 3.4, 0.08, [[0, 0], [w * 0.36, 0], [w * 0.3, 0.5], [0, 0.78]], 0.05), ...bedding(m, w, { drop: 0.6, ...(kid && { cover: m.soft, throws: m.accent }) })]
    for (const x of [-half, half - 0.16]) for (const z of [0.05, 6.6]) items.push(box(wood, x, 0, z, 0.16, high, 0.16, 0.05), ball(m.brass, x + 0.08, high + 0.08, z + 0.08, 0.12))
    for (const z of [0.05, 6.6]) items.push(box(wood, -half, high - 0.15, z, w + 0.24, 0.13, 0.14))
    for (const x of [-half, half - 0.14]) {
      items.push(box(wood, x, high - 0.15, 0.05, 0.14, 0.13, 6.7))
      for (const z of [0.3, 5.55]) items.push(hanging(m.sheer, x + 0.07, 0.4, z + 0.5, 1, high - 0.55, true))
      if (kid) items.push(...bulbs(m, [x + 0.07, high - 0.2, 0.3], [x + 0.07, high - 0.2, 6.5], 12))
    }
    return kid ? [...items, ...teddy(m, w * 0.24, 1.82, 2.1)] : items
  },
  // Padded channels that rise like a shell
  arched(m, w) {
    const [half, count] = [w / 2 + 0.45, 11]
    const each = (half * 2) / count
    return [...Array.from({ length: count }, (_, i) => {
      const x = -half + (i + 0.5) * each
      return box(m.accent, x - each / 2 + 0.01, 0.3, 0.05, each - 0.02, 2 + 2.6 * Math.sqrt(1 - (x / half) ** 2), 0.5, 0.22)
    }), ...frame(m, w, m.accent), ...bedding(m, w, { cover: m.linen, throws: m.accent })]
  },
  // Two beds, one above the other, with a ladder at the foot
  bunk(m, w) {
    const half = w / 2 + 0.12
    const items = [...bedding(m, w, { drop: 0.2 }), placed(bedding(m, w, { drop: 0.2, cover: m.soft, throws: m.accent }), 0, 0, 0, 3.4)]
    for (const x of [-half, half - 0.24]) for (const z of [0.1, 6.95]) items.push(box(m.white, x, 0, z, 0.24, 6.3, 0.24, 0.04))
    for (const y of [0.35, 3.75]) items.push(box(m.wood, -half + 0.1, y, 0.2, half * 2 - 0.2, 0.55, 6.9, 0.03))
    for (const z of [0.14, 6.99]) items.push(...[1.9, 5.2, 5.9].map((y) => box(m.white, -half, y, z, half * 2, 0.34, 0.12, 0.03)))
    for (const x of [-half + 0.02, half - 0.14]) items.push(...[5.1, 5.7].map((y) => box(m.white, x, y, 0.2, 0.12, 0.26, x < 0 ? 6.9 : 5, 0.03)))
    const [a, b] = [-half + 0.35, -half + 1.75]
    items.push(...[a, b].map((x) => beam(m.wood, [x, 0, 8.05], [x, 5.4, 7.2], 0.14, 0.2)), ...[1, 2, 3, 4].map((i) => box(m.wood, a, i * 1.05, 8.05 - i * 0.165 - 0.1, b - a, 0.12, 0.24, 0.03)))
    return items
  },
  car: (m, w) => carBed(m, w),
  // A low bed inside the outline of a house
  house(m, w) {
    const [half, wall, top] = [w / 2 + 0.2, 4.4, 6.5]
    const items = [...bedding(m, w, { low: 0.5, drop: 0.3, cover: m.soft, throws: m.accent }), box(m.wood, -w / 2, 0.1, 0.4, w, 0.45, 6.7, 0.04)]
    for (const z of [0.2, 7]) {
      items.push(...[-half, half].map((x) => box(m.wood, x - 0.11, 0, z - 0.11, 0.22, wall, 0.22, 0.03)), ...[-half, half].map((x) => beam(m.wood, [x, wall - 0.05, z], [0, top, z], 0.2, 0.22)), beam(m.wood, [-half, wall, z], [half, wall, z], 0.16, 0.18))
    }
    for (const [x, y] of [[-half, wall], [half, wall], [0, top]]) items.push(beam(m.wood, [x, y, 0.2], [x, y, 7], 0.18, 0.2))
    items.push(...[1.1, 1.7].map((y) => box(m.wood, -half - 0.06, y, 0.2, 0.12, 0.2, 6.8, 0.03)), ...[1.1, 1.7].map((y) => box(m.wood, half - 0.06, y, 0.2, 0.12, 0.2, 3, 0.03)), box(m.wood, -half, 1.1, 0.14, half * 2, 1.4, 0.1, 0.03),
      ...bulbs(m, [-half, wall, 7.15], [0, top, 7.15], 8), ...bulbs(m, [0, top, 7.15], [half, wall, 7.15], 8), hanging(m.sheer, -half + 0.6, 0.6, 0.5, 1.1, wall - 0.7, false), ...teddy(m, w * 0.2, 1.4, 2.1))
    return items
  },
}

// Clothes on hangers along a rail
const CLOTH = ['#27474e', '#b0643a', '#e4d7bd', '#6b2f3a', '#3b4a6b', '#8a9a7b', '#c9a063', '#f1ece2', '#4a4a4a']
export function clothes(m, x0, x1, y, z) {
  const items = [box(m.metal, x0, y, z, x1 - x0, 0.06, 0.06)]
  for (let x = x0 + 0.12, n = Math.round(x0 * 7 + y); x < x1 - 0.2; x += 0.2, n++) {
    const long = 2.1 + pseudo(n) * 1.2
    items.push(block(m, CLOTH[Math.floor(pseudo(n + 0.5) * CLOTH.length)], x, y - 0.22 - long, z - 0.52, 0.12, long, 1.1, 0.05), pipe(m.metal, [[x + 0.06, y - 0.24, z + 0.03], [x + 0.06, y + 0.08, z + 0.03]], 0.02))
  }
  return items
}
const folded = (m, x, y, z, n) => [0, 1, 2].map((k) => block(m, CLOTH[Math.floor(pseudo(n + k) * CLOTH.length)], x, y + k * 0.17, z, 0.95, 0.15, 1, 0.05))

const carcass = (m, wood, w) => [box(m.dark, -w / 2 + 0.05, 0, 0.1, w - 0.1, 0.25, 1.6), box(wood, -w / 2, 0.25, 0, w, 7.1, 1.85), box(wood, -w / 2 - 0.05, 7.35, 0, w + 0.1, 0.16, 2, 0.03)]
const fronts = (w, draw) => {
  const count = Math.max(2, Math.round(w / 1.6))
  return Array.from({ length: count }, (_, i) => draw(-w / 2 + (i * w) / count, w / count, i)).flat()
}
export const WARDROBES = {
  hinged: (m, wood, w) => [...carcass(m, wood, w), ...fronts(w, (x, each, i) => [
    box(wood, x + 0.02, 0.3, 1.85, each - 0.04, 7, 0.08, 0.02), ...[[0.55, 3], [3.8, 3.2]].map(([y, h]) => box(wood, x + 0.18, y, 1.92, each - 0.36, h, 0.05, 0.02)), box(m.brass, i % 2 ? x + 0.07 : x + each - 0.13, 3, 1.93, 0.06, 1.3, 0.09, 0.02),
  ])],
  // Two or three wide panels in metal frames, one of them bronze glass
  sliding(m, wood, w) {
    const count = w > 5.6 ? 3 : 2
    const each = w / count
    return [...carcass(m, wood, w), box(m.black, -w / 2, 7.22, 1.8, w, 0.14, 0.36), box(m.black, -w / 2, 0.25, 1.8, w, 0.08, 0.36), ...Array.from({ length: count }, (_, i) => {
      const [x, z] = [-w / 2 + i * each - (i ? 0.08 : 0), i % 2 ? 2 : 1.86]
      const wide = each + (i ? 0.08 : 0)
      return [box(i % 2 ? m.bronzeGlass : wood, x + 0.06, 0.38, z, wide - 0.12, 6.8, 0.05), ...[x, x + wide - 0.09].map((a) => box(m.black, a, 0.34, z - 0.01, 0.09, 6.88, 0.1)), ...[0.34, 2.6, 7.13].map((y) => box(m.black, x, y, z - 0.01, wide, 0.09, 0.09))]
    }).flat()]
  },
  mirror: (m, wood, w) => [...carcass(m, wood, w), ...fronts(w, (x, each, i) => [
    box(wood, x + 0.02, 0.3, 1.85, each - 0.04, 7, 0.08, 0.02), box(m.brass, x + 0.1, 0.42, 1.92, each - 0.2, 6.76, 0.02), box(m.mirror, x + 0.14, 0.46, 1.925, each - 0.28, 6.68, 0.03), box(m.brass, i % 2 ? x + 0.03 : x + each - 0.09, 3, 1.93, 0.06, 1.1, 0.1, 0.02),
  ])],
  // Rails, shelves and drawers in the open, with lights
  open(m, wood, w) {
    const bays = Math.max(1, Math.round(w / 2.6))
    const each = w / bays
    const items = [box(wood, -w / 2, 0, 0, w, 7.4, 0.08), box(wood, -w / 2, 0, 0, w, 0.25, 1.85), box(wood, -w / 2, 7.3, 0, w, 0.16, 1.95, 0.02)]
    for (let i = 0; i <= bays; i++) items.push(box(wood, -w / 2 + i * each - (i === bays ? 0.1 : i ? 0.05 : 0), 0, 0, 0.1, 7.4, 1.85))
    for (let i = 0; i < bays; i++) {
      const [a, b] = [-w / 2 + i * each + 0.1, -w / 2 + (i + 1) * each - 0.1]
      items.push(box(m.light, a, 7.24, 1.5, b - a, 0.05, 0.08))
      if (i % 2 === 0) {
        items.push(...clothes(m, a, b, 6.3, 0.95), box(wood, a, 6.55, 0.05, b - a, 0.08, 1.7), ...[0.28, 1.05].flatMap((y) => [box(wood, a + 0.02, y, 0.1, b - a - 0.04, 0.72, 1.72, 0.02), box(m.brass, (a + b) / 2 - 0.4, y + 0.4, 1.8, 0.8, 0.06, 0.09, 0.02)]))
      } else {
        for (let k = 0; k < 5; k++) {
          const y = 0.25 + k * 1.35
          items.push(box(wood, a, y + 1.27, 0.05, b - a, 0.08, 1.7))
          for (let x = a + 0.12, n = i * 9 + k * 5; x < b - 0.95; x += 1.1, n++) items.push(...(k ? folded(m, x, y + 0.02, 0.4, n) : [block(m, '#8a5f3c', x, y + 0.02, 0.6, 0.38, 0.3, 0.95, 0.12), block(m, '#8a5f3c', x + 0.46, y + 0.02, 0.6, 0.38, 0.3, 0.95, 0.12)]))
        }
      }
    }
    return items
  },
}

// ---- children's rooms ----

// A racing car that is a bed
function carBed(m, w) {
  const side = new THREE.Shape()
  side.moveTo(0.1, 0.45).lineTo(0.1, 2.9).quadraticCurveTo(0.9, 3.3, 1.5, 2.5).lineTo(4.6, 2.1).quadraticCurveTo(6.8, 1.95, 7.1, 1.2).lineTo(7.1, 0.45).closePath()
  const items = [box(m.linen, -w / 2 + 0.2, 0.7, 0.5, w - 0.4, 0.75, 5.9, 0.2), drape(m.soft, 0, 1.5, 2.4, w - 0.4, 3.7, 0.12), pillow(m.linen, 0, 1.3, 0.75, w - 1.3, 1.1, 0.5, 0.4), box(m.car2, -w / 2, 0.45, 0.05, w, 2.7, 0.35, 0.12)]
  for (const x of [-w / 2 - 0.12, w / 2 - 0.12]) {
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(side, { depth: 0.2, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }).rotateY(Math.PI / 2), m.car2)
    mesh.position.set(x + 0.02, 0, 0)
    mesh.castShadow = mesh.receiveShadow = true
    items.push(mesh)
    for (const z of [1.5, 5.7]) {
      for (const [material, radius, thick] of [[m.tyre, 0.82, 0.42], [m.metal, 0.5, 0.45], [m.black, 0.16, 0.48]]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thick, 26).rotateZ(Math.PI / 2), material)
        wheel.position.set(x + (x < 0 ? 0 : 0.24), 0.82, -z)
        wheel.castShadow = true
        items.push(wheel)
      }
    }
  }
  items.push(box(m.car2, -w / 2, 0.45, 6.55, w, 1.15, 0.55, 0.25), box(m.black, -w / 2 + 0.7, 0.7, 7.08, w - 1.4, 0.4, 0.08, 0.03), box(m.white, -0.42, 1.42, 6.2, 0.84, 0.3, 0.6, 0.08), box(m.car2, -w / 2 - 0.2, 3.55, 0, w + 0.4, 0.14, 0.7, 0.05), box(m.black, -w / 2 + 0.4, 3, 0.2, 0.12, 0.6, 0.3), box(m.black, w / 2 - 0.5, 3, 0.2, 0.12, 0.6, 0.3))
  for (const x of [-w / 2 + 0.45, w / 2 - 0.45]) items.push(ball(m.lamp, x, 1.05, 7.06, 0.2))
  return items
}

const teddy = (m, x, y, z) => [
  [0, 0.34, 0, 0.34], [0, 0.82, 0, 0.26], [-0.2, 1.03, 0, 0.1], [0.2, 1.03, 0, 0.1], [-0.3, 0.42, 0.12, 0.13], [0.3, 0.42, 0.12, 0.13], [-0.2, 0.12, 0.3, 0.16], [0.2, 0.12, 0.3, 0.16],
].map(([dx, dy, dz, radius]) => ball(m.clay, x + dx, y + dy, z + dz, radius)).concat(ball(m.linen, x, y + 0.76, z + 0.2, 0.11), ball(m.dark, x - 0.09, y + 0.88, z + 0.235, 0.03), ball(m.dark, x + 0.09, y + 0.88, z + 0.235, 0.03))

// Dressing table with bulbs around a round mirror
export const dressingTable = (m, w) => {
  const items = [box(m.white, -w / 2, 2.2, 0, w, 0.4, 1.5, 0.05), ...[[-w / 2 + 0.1, 0.1], [w / 2 - 0.22, 0.1], [-w / 2 + 0.1, 1.25], [w / 2 - 0.22, 1.25]].map(([x, z]) => box(m.white, x, 0, z, 0.12, 2.2, 0.12)), ball(m.brass, 0, 2.4, 1.53, 0.05)]
  for (const [material, radius, out] of [[m.white, 1.15, 0.05], [m.mirror, 0.98, 0.1]]) {
    const glass = cylinder(material, 0, 0, 0, radius, 0.06)
    glass.rotation.x = Math.PI / 2
    glass.position.set(0, 4.1, -out)
    items.push(glass)
  }
  for (let i = 0; i < 10; i++) items.push(ball(m.lamp, Math.cos(i * 0.628) * 1.07, 4.1 + Math.sin(i * 0.628) * 1.07, 0.15, 0.075))
  items.push(turned(m.accent, 0, 0, 2.3, [[0, 0], [0.55, 0.02], [0.62, 0.3], [0.62, 1.2], [0.56, 1.45], [0, 1.5]]), block(m, '#e6a5ad', -w / 2 + 0.4, 2.6, 0.5, 0.16, 0.4, 0.16, 0.04), block(m, '#d9b45e', -w / 2 + 0.7, 2.6, 0.7, 0.14, 0.28, 0.14, 0.04), ...smallPlant(m, w / 2 - 0.4, 2.6, 0.4))
  return items
}

// Low shelves with toys
export const toyShelf = (m, w) => {
  const items = [box(m.white, -w / 2, 0, 0, w, 0.12, 1.1), box(m.white, -w / 2, 2.6, 0, w, 0.12, 1.15, 0.03), box(m.white, -w / 2, 1.3, 0, w, 0.08, 1.1), box(m.white, -w / 2, 0, 0, w, 2.6, 0.05)]
  const bays = Math.max(2, Math.round(w / 1.4))
  const tones = ['#e58a5f', '#5fa8b8', '#e7bd4e', '#8bb174', '#b98bc4']
  for (let i = 0; i <= bays; i++) items.push(box(m.white, -w / 2 + ((w - 0.08) * i) / bays, 0, 0, 0.08, 2.6, 1.1))
  for (let i = 0; i < bays; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / bays
    items.push(block(m, tones[i % 5], x - 0.48, 0.13, 0.15, 0.96, 0.9, 0.85, 0.06))
    if (i % 2) items.push(...[0, 1, 2].map((k) => block(m, tones[(i + k + 1) % 5], x - 0.35 + k * 0.12, 1.38 + k * 0.24, 0.4, 0.5 - k * 0.1, 0.24, 0.5 - k * 0.1)))
    else for (let k = 0; k < 6; k++) items.push(block(m, tones[(i + k) % 5], x - 0.42 + k * 0.13, 1.38, 0.3, 0.12, 0.7 + pseudo(i + k) * 0.25, 0.6))
  }
  return items
}
export const football = (m, x, y, z) => [ball(m.white, x, y + 0.36, z, 0.36), ...[[0, 0.36, 0], [0.3, 0.12, 0.14], [-0.2, 0.1, 0.27], [0.05, 0.12, -0.33], [-0.32, 0.12, -0.08]].map(([dx, dy, dz]) => ball(m.black, x + dx * 0.72, y + 0.36 + dy * 0.72, z + dz * 0.72, 0.13))]
export const rocket = (m, x, y, z) => [turned(m.white, x, y + 0.25, z, [[0, 0], [0.24, 0], [0.32, 0.5], [0.28, 1.1], [0, 1.75]]), turned(m.car2, x, y + 1.42, z, [[0.215, 0], [0, 0.6]]), ...[0, 2.1, 4.2].map((turn) => placed([box(m.car2, 0.2, 0, -0.03, 0.3, 0.75, 0.06, 0.02)], x, z, turn, y)), ball(m.screen, x, y + 1.05, z + 0.24, 0.12)]
export const hoop = (m) => {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 28).rotateX(Math.PI / 2), m.car2)
  ring.position.set(0, 6.05, -0.6)
  const net = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.6, 14, 3, true), m.sheer)
  net.position.set(0, 5.75, -0.6)
  return [box(m.white, -1.05, 5.8, 0.06, 2.1, 1.5, 0.07, 0.02), box(m.car2, -0.4, 6.1, 0.13, 0.8, 0.6, 0.01), box(m.white, -0.34, 6.16, 0.14, 0.68, 0.48, 0.01), ring, net]
}
export const dollhouse = (m) => {
  const roof = new THREE.Shape([new THREE.Vector2(-1.25, 2.3), new THREE.Vector2(1.25, 2.3), new THREE.Vector2(0, 3.3)])
  const top = new THREE.Mesh(new THREE.ExtrudeGeometry(roof, { depth: 1.1, bevelEnabled: false }), m.accent)
  top.position.z = -1.1
  top.castShadow = true
  return [box(m.white, -1.1, 0, 0, 2.2, 2.3, 0.06), ...[0, 1.12, 2.24].map((y) => box(m.white, -1.1, y, 0, 2.2, 0.08, 1)), ...[-1.1, -0.04, 1.02].map((x) => box(m.white, x, 0, 0, 0.08, 2.3, 1)), top,
    block(m, '#e8a3ad', -0.9, 0.1, 0.2, 0.6, 0.35, 0.5, 0.05), block(m, '#8bb7c9', 0.2, 0.1, 0.3, 0.5, 0.5, 0.4, 0.05), block(m, '#e9c46a', -0.8, 1.22, 0.3, 0.7, 0.25, 0.5, 0.05), block(m, '#a5cf9f', 0.3, 1.22, 0.2, 0.35, 0.65, 0.35, 0.03)]
}
export const beanbag = (m) => [turned(m.accent, 0, 0, 1.4, [[0, 0], [1, 0], [1.3, 0.4], [1.2, 1.1], [0.75, 1.7], [0.3, 2.1], [0, 2.15]], 1.05)]
