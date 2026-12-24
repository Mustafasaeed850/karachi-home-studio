// Smaller furniture used in many rooms. Pieces are made with their backs at z = 0 and their fronts towards +z, then stood against a wall.
import * as THREE from 'three'
import { ball, block, box, card, cylinder, foliage, pillow, placed, pseudo, tagged, turned } from './parts.js'

export const plant = (m, x, z, size = 1) => [
  turned(m.clay, x, 0, z, [[0, 0], [0.38 * size, 0], [0.55 * size, 1.1 * size], [0.58 * size, 1.2 * size], [0.5 * size, 1.2 * size], [0, 1.1 * size]]), cylinder(m.trunk, x, 1.1 * size, z, 0.05, 1.3 * size, 0.035),
  foliage(m.leaf, x, 2.75 * size, z, 0.85 * size, 110, 0.3 * size, x + z, 1.2),
]
export const smallPlant = (m, x, y, z) => [turned(m.ceramic, x, y, z, [[0, 0], [0.16, 0], [0.22, 0.32], [0, 0.3]]), foliage(m.leaf, x, y + 0.6, z, 0.3, 30, 0.14, x * 7 + z)]

export const art = (m, name, x, y, w, h) => [box(m.dark, x - w / 2 - 0.09, y - 0.09, 0, w + 0.18, h + 0.18, 0.1, 0.02), box(m.white, x - w / 2, y, 0.06, w, h, 0.05), card(m[name], x - w / 2 + 0.2, y + 0.2, 0.12, w - 0.4, h - 0.4)]

export const tableLamp = (m, x, y, z) => [turned(m.brass, x, y, z, [[0, 0], [0.26, 0], [0.26, 0.05], [0.07, 0.1], [0.1, 0.35], [0.04, 0.7], [0, 0.7]]), turned(m.lamp, x, y + 0.62, z, [[0.44, 0], [0.3, 0.66], [0.28, 0.66], [0.42, 0]])]
export const floorLamp = (m, x, z) => [cylinder(m.brass, x, 0, z, 0.5, 0.07), cylinder(m.brass, x, 0, z, 0.04, 5), turned(m.lamp, x, 4.7, z, [[0.66, 0], [0.44, 0.85], [0.42, 0.85], [0.64, 0]])]

export const nightstand = (m) => [
  box(m.walnut, -0.7, 0.35, 0.05, 1.4, 1.25, 1.35, 0.04), box(m.white, -0.62, 0.45, 1.38, 1.24, 0.5, 0.05, 0.02), box(m.white, -0.62, 1, 1.38, 1.24, 0.5, 0.05, 0.02),
  ...[0.7, 1.25].map((y) => ball(m.brass, 0, y, 1.47, 0.045)), ...[[-0.6, 0.15], [0.5, 0.15], [-0.6, 1.2], [0.5, 1.2]].map(([x, z]) => box(m.brass, x, 0, z, 0.1, 0.35, 0.1)),
  ...tableLamp(m, -0.1, 1.6, 0.6), block(m, '#355c63', 0.22, 1.6, 0.85, 0.42, 0.08, 0.3), block(m, '#c7865a', 0.24, 1.68, 0.87, 0.38, 0.07, 0.27),
]

// Cloth hanging in folds, across x, or along z when `side` is true
export function hanging(material, x, y, z, wide, tall, side, folds = 5) {
  const cloth = new THREE.PlaneGeometry(wide, tall, folds * 6, 1)
  const p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / wide + 0.5) * Math.PI * 2 * folds) * 0.08 + Math.sin(p.getX(i) * 5) * 0.03)
  cloth.computeVertexNormals()
  const mesh = new THREE.Mesh(cloth, material)
  mesh.position.set(x, y + tall / 2, -z)
  if (side) mesh.rotation.y = Math.PI / 2
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export const drawers = (m, w, material, rows = 2) => {
  const items = [box(material, -w / 2, 0.45, 0, w, 2.05, 1.5, 0.04), box(m.stone, -w / 2 - 0.04, 2.5, 0, w + 0.08, 0.09, 1.56, 0.02)]
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < rows; j++) {
      const [x, y, h] = [-w / 2 + (i * w) / 2 + 0.05, 0.53 + (j * 1.9) / rows, 1.9 / rows - 0.06]
      items.push(box(material, x, y, 1.48, w / 2 - 0.1, h, 0.08, 0.02), box(m.brass, x + w / 4 - 0.35, y + h / 2, 1.56, 0.6, 0.06, 0.07, 0.02))
    }
  }
  for (const x of [-w / 2 + 0.12, w / 2 - 0.24]) for (const z of [0.12, 1.24]) items.push(box(m.brass, x, 0, z, 0.12, 0.46, 0.12))
  return items
}
export const dresser = (m, w) => [
  ...drawers(m, w, m.walnut), box(m.brass, -w * 0.32, 3.1, 0, w * 0.64, 3.3, 0.06, 0.02), box(m.mirror, -w * 0.32 + 0.07, 3.17, 0.05, w * 0.64 - 0.14, 3.16, 0.03), ...smallPlant(m, w * 0.4, 2.59, 0.6),
  turned(m.ceramic, -w * 0.38, 2.59, 0.7, [[0, 0], [0.14, 0], [0.22, 0.3], [0.08, 0.62], [0.12, 0.7]]),
]
export const tvStand = (m, w) => [...drawers(m, w, m.white, 1), box(m.black, -w / 2 + 0.25, 3, 0.1, w - 0.5, (w - 0.5) * 0.57, 0.12, 0.03), card(m.tv, -w / 2 + 0.31, 3.06, 0.23, w - 0.62, (w - 0.5) * 0.57 - 0.12), box(m.black, -0.8, 2.6, 0.7, 1.6, 0.2, 0.3, 0.06)]

export const officeChair = (m, x, z, turn = Math.PI, material = m.accent) => {
  const items = [box(material, -0.8, 1.45, -0.75, 1.6, 0.3, 1.5, 0.12), box(material, -0.72, 1.85, -0.92, 1.44, 1.75, 0.22, 0.1), box(m.black, -0.08, 1.3, -0.95, 0.16, 1, 0.1), cylinder(m.metal, 0, 0.35, 0, 0.09, 1.1), box(m.black, -0.92, 1.95, -0.5, 0.14, 0.09, 0.9, 0.03), box(m.black, 0.78, 1.95, -0.5, 0.14, 0.09, 0.9, 0.03)]
  for (let i = 0; i < 5; i++) {
    const leg = placed([box(m.black, -0.06, 0.18, 0, 0.12, 0.14, 0.85), ball(m.black, 0, 0.1, 0.8, 0.1)], 0, 0, (i * Math.PI * 2) / 5)
    items.push(leg)
  }
  return placed(items, x, z, turn)
}

export const desk = (screen) => (m, w) => [
  box(m.wood, -w / 2, 2.35, 0, w, 0.14, 2.2, 0.03), box(m.white, w / 2 - 1.35, 0.1, 0.15, 1.25, 2.25, 1.85, 0.03), ...[0.45, 1.15, 1.85].map((y) => box(m.brass, w / 2 - 0.95, y, 2, 0.45, 0.05, 0.05)), box(m.black, -w / 2 + 0.08, 0, 0.15, 0.09, 2.35, 1.9),
  ...(screen ? [box(m.black, -1, 3.05, 0.35, 2, 1.25, 0.09, 0.03), card(m.computer, -0.94, 3.11, 0.45, 1.88, 1.13), box(m.black, -0.1, 2.49, 0.35, 0.2, 0.6, 0.08), box(m.black, -0.4, 2.49, 0.25, 0.8, 0.03, 0.5, 0.01), box(m.white, -0.75, 2.49, 1.25, 1.5, 0.05, 0.45, 0.02), box(m.white, 0.95, 2.49, 1.3, 0.2, 0.06, 0.32, 0.03)] : []),
  ...tableLamp(m, -w / 2 + 0.5, 2.49, 0.5), officeChair(m, -0.1, 2.75),
]

const SPINES = ['#7a2e26', '#24494f', '#c7a15a', '#3c5a3f', '#e4d7bd', '#5b3a57', '#b0643a', '#2b3a5c', '#8b8577']
// Books standing on a shelf, sometimes with a plant. The shelf is at height y, `step` feet below the next one.
export function books(m, from, wide, y, step, seed) {
  const items = []
  let n = seed
  const kind = pseudo(n)
  if (kind > 0.86) items.push(...smallPlant(m, from + wide * 0.3, y, 0.6))
  let x = from + (kind > 0.86 ? wide * 0.5 : 0)
  const end = from + wide - 0.16 - pseudo(n + 3) * wide * 0.3
  while (x < end) {
    const [thick, high] = [0.09 + pseudo(++n) * 0.12, Math.min(0.62 + pseudo(n + 0.4) * 0.38, step - 0.22)]
    items.push(block(m, SPINES[Math.floor(pseudo(n + 0.7) * SPINES.length)], x, y, 0.12 + pseudo(n + 0.2) * 0.08, thick, high, 0.74))
    x += thick + 0.006
  }
  return items
}
// Shelves of books up to `tall`
export const bookcase = (tall, material = 'walnut') => (m, w) => {
  const bays = Math.max(1, Math.round(w / 3))
  const each = w / bays
  const wood = m[material]
  const items = [box(wood, -w / 2, 0, 0, w, 0.35, 1.1), box(wood, -w / 2, 0.35, 0, w, tall - 0.5, 0.06), box(wood, -w / 2, tall - 0.18, 0, w, 0.2, 1.22, 0.03)]
  for (let i = 0; i <= bays; i++) items.push(box(wood, -w / 2 + i * each - (i === bays ? 0.1 : i ? 0.05 : 0), 0.3, 0, 0.1, tall - 0.45, 1.08))
  const rows = Math.floor((tall - 0.6) / 1.2)
  const step = (tall - 0.55) / rows
  for (let row = 0; row < rows; row++) {
    const y = 0.35 + row * step
    items.push(box(wood, -w / 2, y, 0, w, 0.07, 1.05))
    for (let i = 0; i < bays; i++) items.push(...books(m, -w / 2 + i * each + 0.12, each - 0.12, y + 0.07, step, row * 31 + i * 57 + Math.round(w * 10)))
  }
  return items
}

export const armchair = (m) => [
  box(m.accent, -1.3, 0.65, 0.1, 2.6, 0.6, 2.6, 0.14), box(m.accent, -1.3, 0.8, 0.05, 2.6, 2.35, 0.6, 0.24), box(m.accent, -1.35, 0.8, 0.1, 0.5, 1.35, 2.5, 0.2), box(m.accent, 0.85, 0.8, 0.1, 0.5, 1.35, 2.5, 0.2),
  box(m.accent, -0.82, 1.2, 0.5, 1.64, 0.42, 2.15, 0.16), pillow(m.linen, 0, 1.6, 1, 1.35, 1.05, 0.45, 0.3), ...[[-1.15, 0.3], [1, 0.3], [-1.15, 2.4], [1, 2.4]].map(([x, z]) => box(m.brass, x, 0, z, 0.13, 0.66, 0.13)),
]

export const coffeeTable = (m, w = 3.4) => [
  box(m.stone, -w / 2, 1.2, -1, w, 0.12, 2, 0.04), box(m.wood, -w / 2 + 0.15, 0.45, -0.85, w - 0.3, 0.07, 1.7), ...[[-w / 2 + 0.06, -0.94], [w / 2 - 0.16, -0.94], [-w / 2 + 0.06, 0.84], [w / 2 - 0.16, 0.84]].map(([x, z]) => box(m.brass, x, 0, z, 0.1, 1.2, 0.1)),
  block(m, '#24494f', -w / 2 + 0.4, 1.32, -0.5, 0.95, 0.09, 0.7), block(m, '#d9c49a', -w / 2 + 0.45, 1.41, -0.46, 0.85, 0.08, 0.62), ...smallPlant(m, w / 2 - 0.6, 1.32, 0.1),
  block(m, '#8a5f3c', -w / 2 + 0.3, 0.52, -0.5, 1, 0.16, 0.8),
]
export const sideTable = (m, x, z) => [cylinder(m.stone, x, 1.55, z, 0.75, 0.09), cylinder(m.brass, x, 0.05, z, 0.06, 1.5), cylinder(m.brass, x, 0, z, 0.5, 0.06), ...tableLamp(m, x, 1.64, z)]

// A flat carpet. `persian` ones show one whole pattern with fringes at the ends.
export function rug(m, x, z, w, d, persian) {
  if (!persian) return [tagged('floor', [box(m.rug, x - w / 2, 0.005, z - d / 2, w, 0.06, d, 0.02), box(m.soft, x - w / 2 + 0.35, 0.03, z - d / 2 + 0.35, w - 0.7, 0.045, d - 0.7)])]
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m.persian)
  top.position.set(x, 0.055, -z)
  top.receiveShadow = true
  return [tagged('floor', [top, box(m.linen, x - w / 2 - 0.15, 0.005, z - d / 2, w + 0.3, 0.04, d)])]
}
export const roundRug = (m, x, z, radius) => [tagged('floor', [cylinder(m.rug, x, 0.005, z, radius, 0.05), cylinder(m.soft, x, 0.03, z, radius - 0.35, 0.04)])]

export const sideboard = (m, w) => [...drawers(m, w, m.walnut), ...tableLamp(m, -w / 2 + 0.5, 2.59, 0.7), ...smallPlant(m, w / 2 - 0.5, 2.59, 0.7), ...art(m, 'sea', 0, 4.1, Math.min(w - 0.6, 3.6), 2.4)]
export const console = (m, w) => [
  box(m.stone, -w / 2, 2.5, 0, w, 0.1, 1.05, 0.02), ...[-w / 2 + 0.05, w / 2 - 0.15].flatMap((x) => [0.05, 0.88].map((z) => box(m.brass, x, 0, z, 0.1, 2.5, 0.1))), box(m.wood, -w / 2 + 0.1, 0.6, 0.08, w - 0.2, 0.08, 0.85),
  box(m.brass, -w * 0.3 - 0.05, 3.35, 0, w * 0.6 + 0.1, 3.1, 0.05, 0.02), box(m.mirror, -w * 0.3, 3.4, 0.04, w * 0.6, 3, 0.03), ...smallPlant(m, w * 0.32, 2.6, 0.5), block(m, '#c9a063', -w * 0.36, 2.6, 0.3, 0.6, 0.12, 0.45, 0.04),
  ...[[-0.7, '#3b2f2a'], [-0.15, '#7b4a2b'], [0.4, '#2b3a5c']].map(([x, colour]) => block(m, colour, x * Math.min(w / 2.4, 1), 0.68, 0.25, 0.36, 0.28, 0.6, 0.08)),
]
export const airConditioner = (m) => [box(m.white, -1.5, 0, 0, 3, 0.95, 0.75, 0.16), box(m.dark, -1.3, 0.1, 0.62, 2.6, 0.07, 0.1), box(m.skirting, -1.35, 0.2, 0.72, 2.7, 0.02, 0.05)]

export const prayerMat = (m, colour, x, z) => {
  const arch = new THREE.Shape()
  arch.moveTo(-0.72, 0).lineTo(-0.72, 2.3).quadraticCurveTo(-0.7, 3.1, 0, 3.55).quadraticCurveTo(0.7, 3.1, 0.72, 2.3).lineTo(0.72, 0).closePath()
  const niche = new THREE.Mesh(new THREE.ShapeGeometry(arch).rotateX(-Math.PI / 2), m.linen)
  niche.position.set(0, 0.062, 1.9)
  return placed([block(m, colour, -1.05, 0.01, -2.1, 2.1, 0.05, 4.2), box(m.linen, -1.05, 0.01, -2.25, 2.1, 0.03, 4.5), niche], x, z)
}
