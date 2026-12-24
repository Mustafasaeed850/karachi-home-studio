// Bathrooms, down to the taps. Fittings are made with their backs at z = 0, facing +z, then stood against a wall.
import * as THREE from 'three'
import { WARDROBES } from './beds.js'
import { CUT, against, ball, box, cutout, cylinder, flatShape, foliage, gaps, inset, pipe, placed, pseudo, tagged, tint, turned } from './parts.js'

const disc = (m, x, y, z, radius, thick, long) => turned(m, x, y, z, [[0, 0], [radius, 0], [radius + 0.02, thick / 2], [radius, thick], [0, thick]], long)

// ---- toilets ----

// Hand spray on a hose beside the toilet, with its own tap
const muslimShower = (m, x) => [
  cylinder(m.metal, x, 1.55, 0.12, 0.06, 0.14), box(m.metal, x - 0.06, 1.7, 0.02, 0.12, 0.12, 0.2, 0.03), box(m.metal, x - 0.07, 2.3, 0, 0.14, 0.2, 0.16, 0.03),
  pipe(m.metal, [[x, 1.6, 0.2], [x + 0.1, 0.9, 0.3], [x + 0.24, 0.75, 0.3], [x + 0.2, 1.4, 0.28], [x, 2.2, 0.2]], 0.028),
  pipe(m.metal, [[x, 2.2, 0.2], [x, 2.62, 0.2], [x, 2.75, 0.32]], 0.05), cylinder(m.metal, x, 2.7, 0.34, 0.09, 0.07),
]

const paperHolder = (m, x) => [
  box(m.metal, x - 0.24, 2.36, 0, 0.48, 0.05, 0.34, 0.02), new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.38, 20).rotateZ(Math.PI / 2).translate(x, 2.2, -0.22), m.white),
]

export function toilet(m, style) {
  if (style === 'squat') {
    // A tiled step with a pan sunk into it, a cistern above, and the tap and lota
    return [
      box(m.white, -1.05, 0, 0, 2.1, 0.5, 0.55), box(m.white, -1.05, 0, 2.1, 2.1, 0.5, 0.35), box(m.white, -1.05, 0, 0.55, 0.55, 0.5, 1.55), box(m.white, 0.5, 0, 0.55, 0.55, 0.5, 1.55),
      turned(m.ceramic, 0, 0.14, 1.32, [[0, 0], [0.16, 0.02], [0.28, 0.2], [0.33, 0.4], [0.5, 0.43], [0.5, 0.36]], 1.58), cylinder(m.dark, 0, 0.17, 1.78, 0.12, 0.02),
      box(m.ceramic, -0.82, 0.5, 0.95, 0.38, 0.09, 0.95, 0.04), box(m.ceramic, 0.44, 0.5, 0.95, 0.38, 0.09, 0.95, 0.04),
      ...[-0.63, 0.63].flatMap((x) => [0.2, 0.4, 0.6].map((dz) => box(m.white, x - 0.15, 0.585, 0.95 + dz, 0.3, 0.02, 0.06))),
      box(m.ceramic, -0.6, 5, 0, 1.2, 0.95, 0.5, 0.08), box(m.metal, 0.4, 5.75, 0.45, 0.3, 0.06, 0.1, 0.02), cylinder(m.metal, 0, 0.5, 0.16, 0.05, 4.5),
      turned(m.metal, 0.85, 0.5, 0.35, [[0, 0], [0.17, 0], [0.24, 0.2], [0.16, 0.4], [0.2, 0.48]]), pipe(m.metal, [[0.85, 1.6, 0], [0.85, 1.6, 0.25], [0.85, 1.45, 0.32]], 0.045),
      ...muslimShower(m, -0.88),
    ]
  }
  if (style === 'smart') {
    // One smooth piece with a closed lid, a night light underneath and its buttons on the wall
    return [
      turned(m.ceramic, 0, 0.06, 1.5, [[0, 0], [0.46, 0], [0.5, 0.1], [0.56, 0.85], [0.63, 1.2], [0.62, 1.32], [0, 1.34]], 1.36, 40), box(m.ceramic, -0.6, 0.06, 0, 1.2, 1.62, 1.1, 0.16), turned(m.ceramic, 0, 1.41, 1.5, [[0, 0], [0.62, 0], [0.64, 0.05], [0.58, 0.12], [0, 0.14]], 1.34, 40),
      turned(m.poolLight, 0, 0.01, 1.4, [[0, 0], [0.52, 0], [0.5, 0.05], [0, 0.05]], 1.5, 32), box(m.black, 0.95, 2.6, 0, 0.7, 0.42, 0.06, 0.02), ...[0, 1, 2].map((i) => box(m.poolLight, 1.03 + i * 0.2, 2.76, 0.055, 0.12, 0.1, 0.01)), ...muslimShower(m, -0.98), ...paperHolder(m, 1.3),
    ]
  }
  const hung = style === 'wall_hung'
  const z = hung ? 1.55 : 1.42 // middle of the bowl
  const bowl = hung
    ? [[0, 0.52], [0.24, 0.52], [0.44, 0.72], [0.58, 1.08], [0.62, 1.3], [0.6, 1.36], [0.46, 1.34], [0.36, 1.06], [0.16, 0.8], [0, 0.78]]
    : [[0, 0], [0.42, 0], [0.4, 0.12], [0.34, 0.4], [0.42, 0.78], [0.58, 1.12], [0.62, 1.3], [0.6, 1.36], [0.46, 1.34], [0.36, 1.06], [0.16, 0.8], [0, 0.78]]
  const lid = disc(m.ceramic, 0, 0, 0, 0.6, 0.08, 1.24)
  lid.rotation.x = Math.PI / 2 - 0.16 // leaning back against the cistern
  lid.position.set(0, 2.1, -(z - 0.62))
  const items = [
    turned(m.ceramic, 0, 0, z, bowl, 1.28, 36), lid,
    turned(m.ceramic, 0, 1.36, z, [[0.45, 0.02], [0.47, 0.08], [0.6, 0.09], [0.63, 0.03], [0.61, 0], [0.46, 0]], 1.26, 36),
    disc(m.water, 0, 0.88, z, 0.24, 0.02, 1.2), ...muslimShower(m, -0.98), ...paperHolder(m, 0.98),
  ]
  if (hung) {
    items.push(box(m.wall, -1.02, 0, 0, 2.04, 3.7, 0.5), box(m.stone, -1.05, 3.7, 0, 2.1, 0.1, 0.55), box(m.ceramic, -0.42, 0.5, 0.45, 0.84, 0.82, 0.7, 0.14),
      box(m.metal, -0.4, 2.85, 0.5, 0.8, 0.52, 0.03, 0.02), box(m.white, -0.3, 2.95, 0.52, 0.28, 0.32, 0.03, 0.02), box(m.white, 0.02, 2.95, 0.52, 0.28, 0.32, 0.03, 0.02), foliage(m.leaf, 0.7, 4.05, 0.26, 0.24, 26, 0.12, 4), turned(m.clay, 0.7, 3.8, 0.26, [[0, 0], [0.13, 0], [0.17, 0.2], [0, 0.18]]))
  } else {
    items.push(box(m.ceramic, -0.4, 0, 0.12, 0.8, 1.3, 1, 0.12), box(m.ceramic, -0.68, 1.36, 0.04, 1.36, 1.24, 0.62, 0.1), box(m.ceramic, -0.72, 2.58, 0.02, 1.44, 0.12, 0.68, 0.05), cylinder(m.metal, 0, 2.7, 0.36, 0.13, 0.04))
  }
  return items
}

// ---- basins and mirrors ----

const mixer = (m, x, y, z, tall) => [
  cylinder(m.metal, x, y, z, 0.1, 0.06), pipe(m.metal, [[x, y, z], [x, y + tall, z], [x, y + tall + 0.14, z + 0.18], [x, y + tall + 0.06, z + 0.48], [x, y + tall - 0.06, z + 0.5]], 0.055), box(m.metal, x - 0.035, y + tall + 0.12, z - 0.18, 0.07, 0.05, 0.28, 0.02),
]

const MIRRORS = {
  rectangle: (m, wide) => [box(m.mirror, -wide / 2, 3.95, 0.05, wide, 2.6, 0.05), box(m.brass, -wide / 2 - 0.06, 3.89, 0, wide + 0.12, 2.72, 0.06, 0.02), box(m.metal, -wide * 0.32, 6.78, 0, wide * 0.64, 0.1, 0.28, 0.03), box(m.light, -wide * 0.3, 6.75, 0.14, wide * 0.6, 0.04, 0.1)],
  round(m, wide) {
    const r = Math.min(wide, 2.6) / 2
    return [[m.light, r + 0.05, 0.04, 0.06], [m.mirror, r, 0.06, 0.12]].map(([material, radius, thick, out]) => {
      const part = disc(material, 0, 0, 0, radius, thick)
      part.rotation.x = -Math.PI / 2
      part.position.set(0, 5.2, -out)
      return part
    })
  },
  arch(m, wide) {
    const w = Math.min(wide, 2.6)
    const shape = (by) => new THREE.Shape().moveTo(-w / 2 - by, 3.9 - by).lineTo(w / 2 + by, 3.9 - by).lineTo(w / 2 + by, 5.6).absarc(0, 5.6, w / 2 + by, 0, Math.PI, false).closePath()
    return [cutout(m.brass, shape(0.07), 0, 0, 0, 0.07), cutout(m.mirror, shape(0), 0, 0, 0.05, 0.05)]
  },
  led: (m, wide) => [box(m.light, -wide / 2 - 0.03, 3.87, 0, wide + 0.06, 2.86, 0.05), box(m.mirror, -wide / 2, 3.9, 0.05, wide, 2.8, 0.04), ...[-wide / 2 + 0.12, wide / 2 - 0.2].map((x) => box(m.light, x, 4.02, 0.085, 0.08, 2.56, 0.01)), ...[4.02, 6.5].map((y) => box(m.light, -wide / 2 + 0.12, y, 0.085, wide - 0.24, 0.08, 0.01))],
}

const soap = (m, x, y) => [tint(cylinder(m.painted, x, y, 0.4, 0.1, 0.34), '#c98f6b'), cylinder(m.metal, x, y + 0.34, 0.4, 0.03, 0.12), box(m.metal, x - 0.03, y + 0.45, 0.4, 0.06, 0.03, 0.16)]
const sunk = (m, x, y) => [turned(m.ceramic, x, y, 0.86, [[0, 0.02], [0.3, 0.02], [0.62, 0.05], [0.66, 0.09], [0.62, 0.13], [0.54, 0.05], [0.1, 0.03]], 0.8, 36), cylinder(m.metal, x, y + 0.03, 0.86, 0.07, 0.02), ...mixer(m, x, y + 0.03, 0.2, 0.4)]
const doors = (m, wide, count) => Array.from({ length: count }, (_, i) => {
  const [x, w] = [-wide / 2 + (i * wide) / count, wide / count]
  return [box(m.cabinet, x + 0.03, 0.36, 1.55, w - 0.06, 2.3, 0.07, 0.02), box(m.metal, i % 2 ? x + 0.12 : x + w - 0.17, 1.7, 1.62, 0.05, 0.7, 0.08, 0.02)]
}).flat()
const TOP = 2.72
const VANITIES = {
  cabinet: (m, wide) => [box(m.stone, -wide / 2 - 0.03, TOP, 0, wide + 0.06, 0.13, 1.68, 0.02), box(m.dark, -wide / 2 + 0.05, 0, 0.1, wide - 0.1, 0.3, 1.35), box(m.cabinet, -wide / 2, 0.3, 0, wide, 2.42, 1.55), ...doors(m, wide, 2), ...sunk(m, 0, TOP + 0.1), ...soap(m, -wide / 2 + 0.28, TOP + 0.13)],
  // Fixed to the wall with a light underneath and a square basin
  floating(m, wide) {
    const w = Math.min(wide - 0.5, 1.9)
    return [box(m.wood, -wide / 2, 1.6, 0, wide, 1.12, 1.6, 0.03), box(m.dark, -wide / 2 + 0.02, 2.14, 1.58, wide - 0.04, 0.05, 0.03), box(m.light, -wide / 2 + 0.1, 1.56, 0.8, wide - 0.2, 0.03, 0.08), box(m.stone, -wide / 2 - 0.02, TOP, 0, wide + 0.04, 0.1, 1.66, 0.02),
      box(m.ceramic, -w / 2, TOP + 0.1, 0.4, w, 0.06, 1.2), ...[[-w / 2, 0.4, w, 0.07], [-w / 2, 1.53, w, 0.07], [-w / 2, 0.4, 0.07, 1.2], [w / 2 - 0.07, 0.4, 0.07, 1.2]].map(([x, z, a, b]) => box(m.ceramic, x, TOP + 0.1, z, a, 0.4, b, 0.02)), cylinder(m.metal, 0, TOP + 0.16, 1, 0.08, 0.02), ...mixer(m, 0, TOP + 0.1, 0.2, 0.62), ...soap(m, -wide / 2 + 0.2, TOP + 0.1)]
  },
  // A bowl on a thick wooden shelf
  bowl: (m, wide) => [
    box(m.walnut, -wide / 2, TOP - 0.16, 0, wide, 0.3, 1.65, 0.05), ...[-wide / 2 + 0.06, wide / 2 - 0.16].flatMap((x) => [0.08, 1.4].map((z) => box(m.black, x, 0, z, 0.1, TOP - 0.16, 0.1))), box(m.walnut, -wide / 2 + 0.05, 0.55, 0.05, wide - 0.1, 0.12, 1.5, 0.03),
    ...[-1, 1].map((s) => box(m.rattan, s * (wide / 4) - wide / 5, 0.67, 0.25, wide / 2.5, 0.75, 1.1, 0.08)), ...[0, 0.2].map((y) => box(m.soft, -wide / 4 - 0.4, 1.42 + y, 0.4, 0.8, 0.19, 0.8, 0.07)),
    turned(m.ceramic, 0.1, TOP + 0.14, 0.86, [[0, 0], [0.34, 0], [0.56, 0.2], [0.64, 0.42], [0.6, 0.44], [0.48, 0.24], [0.12, 0.08], [0, 0.08]], 0.9, 36), cylinder(m.metal, 0.1, TOP + 0.21, 0.86, 0.07, 0.02), ...mixer(m, 0.1, TOP + 0.14, 0.18, 0.74), ...soap(m, -wide / 2 + 0.26, TOP + 0.14),
  ],
  double: (m, wide) => [box(m.stone, -wide / 2 - 0.03, TOP, 0, wide + 0.06, 0.13, 1.68, 0.02), box(m.dark, -wide / 2 + 0.05, 0, 0.1, wide - 0.1, 0.3, 1.35), box(m.cabinet, -wide / 2, 0.3, 0, wide, 2.42, 1.55), ...doors(m, wide, 4), ...sunk(m, -wide / 4, TOP + 0.1), ...sunk(m, wide / 4, TOP + 0.1), ...soap(m, 0, TOP + 0.13)],
  pedestal: (m) => [
    turned(m.ceramic, 0, 0, 0.72, [[0, 0], [0.42, 0], [0.38, 0.1], [0.25, 0.4], [0.22, 1.5], [0.32, 2.1], [0, 2.1]]), turned(m.ceramic, 0, 1.95, 0.85, [[0, 0], [0.3, 0.02], [0.7, 0.4], [0.86, 0.72], [0.84, 0.8], [0.66, 0.78], [0.5, 0.5], [0.12, 0.3], [0, 0.3]], 0.86, 36),
    box(m.ceramic, -0.5, 2.3, 0, 1, 0.44, 0.35, 0.08), cylinder(m.metal, 0, 2.26, 0.85, 0.09, 0.02), ...mixer(m, 0, 2.72, 0.2, 0.34), ...soap(m, -0.36, 2.74),
  ],
}
// Basin and mirror, `wide` feet across
export function vanity(m, kind, look, wide) {
  const glass = kind === 'double' ? [-wide / 4, wide / 4].map((x) => placed(MIRRORS[look](m, wide / 2 - 0.3), x, 0)) : MIRRORS[look](m, kind === 'pedestal' ? 1.7 : wide - 0.2)
  return [tagged('vanity', VANITIES[kind](m, wide)), tagged('mirror', glass)]
}

// ---- showers ----

const bottles = (m, x, y, z) => [[0, '#e7e1d4', 0.36], [0.24, '#5c8f8a', 0.46], [0.46, '#d08a55', 0.3]].map(([dx, colour, tall]) => tint(cylinder(m.painted, x + dx, y, z, 0.09, tall), colour))

// Riser rail, hand shower, hose and mixer, on a wall
const handShower = (m) => [
  cylinder(m.metal, 0, 3.6, 0.16, 0.045, 3.1), box(m.metal, -0.5, 3.3, 0.02, 1, 0.16, 0.2, 0.06), cylinder(m.metal, -0.52, 3.26, 0.12, 0.09, 0.24), cylinder(m.metal, 0.52, 3.26, 0.12, 0.09, 0.24),
  pipe(m.metal, [[0, 6.2, 0.2], [0, 6.45, 0.45], [0, 6.35, 0.75]], 0.05), turned(m.metal, 0, 6.16, 0.8, [[0, 0], [0.28, 0], [0.26, 0.07], [0.07, 0.16], [0, 0.17]]),
  pipe(m.metal, [[0.1, 3.3, 0.2], [0.42, 2.5, 0.28], [0.3, 2.1, 0.3], [0.12, 3.4, 0.28], [0.02, 6, 0.26]], 0.03),
]

const rainShower = (m, H) => [
  cylinder(m.metal, 0, 7.4, 1.45, 0.05, H - 7.4), cylinder(m.metal, 0, 7.28, 1.45, 0.5, 0.12), cylinder(m.black, 0, 7.27, 1.45, 0.46, 0.02),
  box(m.metal, -0.2, 3.5, 0, 0.4, 0.9, 0.05, 0.02), cylinder(m.metal, 0, 3.62, 0.1, 0.12, 0.05), cylinder(m.metal, 0, 4.1, 0.1, 0.09, 0.05),
]

const pane = (m, x, z, w, d, tall = 6.6) => [box(m.railGlass, x, 0.1, z, Math.max(w, 0.05), tall, Math.max(d, 0.05)), box(m.metal, x, tall + 0.08, z, Math.max(w, 0.09), 0.07, Math.max(d, 0.09))]

// A shower with the wall behind it and walls at its sides, unless `open` says that the left (-1) or right (1) one is missing
export function shower(m, kind, wide, deep, H, open = 0) {
  if (kind === 'none') return []
  const half = wide / 2
  const tap = open > 0 ? -1 : 1 // the taps go on a side wall
  const items = [placed(kind === 'rain' ? rainShower(m, H) : handShower(m), tap * half, deep / 2, (tap * Math.PI) / 2), cylinder(m.metal, 0, 0.1, deep * 0.55, 0.16, 0.02)]
  const niche = -tap * (half - 0.9)
  items.push(box(m.dark, niche - 0.5, 3.9, 0, 1, 1.1, 0.03), box(m.stone, niche - 0.55, 3.84, 0, 1.1, 0.07, 0.32), box(m.stone, niche - 0.55, 5, 0, 1.1, 0.07, 0.32), ...bottles(m, niche - 0.25, 3.91, 0.16))
  if (kind === 'open') {
    // No glass: a wet floor with a bucket, mug and stool
    return [...items, box(m.metal, -half, 0.02, deep - 0.05, wide, 0.03, 0.1), tint(turned(m.painted, -tap * (half - 0.8), 0.02, deep - 1.1, [[0, 0], [0.42, 0], [0.55, 1.05], [0.58, 1.06], [0.52, 1], [0.4, 0.06], [0, 0.06]]), '#2f7fb0'),
      tint(turned(m.painted, -tap * (half - 1.45), 0.02, deep - 0.75, [[0, 0], [0.18, 0], [0.22, 0.36], [0.2, 0.36], [0, 0.04]]), '#e3b23c'), box(m.wood, tap * (half - 0.9) - 0.55, 0.75, deep - 1.6, 1.1, 0.12, 0.8, 0.04),
      ...[[-0.5, -1.55], [0.42, -1.55], [-0.5, -0.95], [0.42, -0.95]].map(([x, z]) => box(m.wood, tap * (half - 0.9) + x, 0, deep + z, 0.09, 0.75, 0.09))]
  }
  if (kind === 'round') {
    // A quarter circle in the corner
    const r = Math.min(wide - 0.1, deep, 3.6)
    const curve = (material, y, tall, size, thick) => {
      const shape = new THREE.Shape().absarc(0, 0, size, 0, Math.PI / 2, false).absarc(0, 0, size - thick, Math.PI / 2, 0, true)
      const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: tall, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2), material)
      mesh.position.y = y
      mesh.castShadow = mesh.receiveShadow = true
      return mesh
    }
    const corner = placed([curve(m.stone, 0, 0.32, r, r - 0.01), curve(m.railGlass, 0.32, 6.1, r, 0.05), curve(m.metal, 6.4, 0.09, r + 0.03, 0.1), curve(m.metal, 0.3, 0.07, r + 0.03, 0.1), box(m.metal, r * 0.7, 2.7, r * 0.74, 0.07, 1.4, 0.1, 0.03)], tap * half, 0)
    corner.scale.x = -tap
    return [...items, corner]
  }
  // Glass in front with a gap to walk in, framed for "glass" and bare for "rain"
  const width = wide * (kind === 'rain' ? 0.6 : 0.52)
  const from = tap > 0 ? half - width : -half // the fixed sheet is on the side of the taps
  items.push(box(m.stone, -half, 0, 0, wide, 0.1, deep), ...pane(m, from, deep - 0.08, width, 0), ...(open ? pane(m, open * half - (open > 0 ? 0.08 : 0), 0, 0, deep) : []))
  if (kind === 'glass') {
    const edge = tap > 0 ? from : from + width
    items.push(...pane(m, tap > 0 ? -half + 0.03 : edge + 0.03, deep - 0.08, wide - width - 0.05, 0), box(m.metal, edge - 0.03, 0.1, deep - 0.1, 0.06, 6.6, 0.1), box(m.metal, edge - tap * 0.25, 2.8, deep - 0.02, 0.07, 1.3, 0.12, 0.03))
  }
  return items
}

// ---- tubs ----

// An oval tub standing `y` off the floor. `rise` lifts both ends.
function shell(m, long, deep, high, rise, y = 0) {
  const [rx, rz] = [long / 2, deep / 2]
  const mesh = turned(m.ceramic, 0, y, rz, [[0, 0.02], [0.62, 0.02], [0.72, 0.1], [0.86, 0.55], [0.98, 0.97], [1, 1], [0.97, 1.02], [0.92, 0.98], [0.8, 0.5], [0.66, 0.16], [0, 0.12]].map(([r, h]) => [r, h * high]), 1, 56)
  const p = mesh.geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * rx, p.getY(i) * (1 + rise * Math.abs(p.getX(i)) ** 3), p.getZ(i) * rz)
  mesh.geometry.computeVertexNormals()
  const water = disc(m.water, 0, y + high * 0.68, rz, 1, 0.02)
  water.scale.set(rx * 0.84, 1, rz * 0.84)
  return [mesh, water]
}
// Taps that stand on the floor beside a tub
const filler = (m, x, z) => [cylinder(m.metal, x, 0, z, 0.2, 0.04), pipe(m.metal, [[x, 0, z], [x, 2.7, z], [x, 3.05, z + 0.2], [x, 2.95, z + 0.75]], 0.06), box(m.metal, x - 0.3, 2.3, z - 0.06, 0.6, 0.1, 0.12, 0.03), pipe(m.metal, [[x + 0.24, 2.4, z], [x + 0.34, 1.6, z + 0.1], [x + 0.26, 2.3, z + 0.12]], 0.025)]
const rounded = (w, d, r, Kind = THREE.Shape) => new Kind().moveTo(-w / 2 + r, -d / 2).lineTo(w / 2 - r, -d / 2).absarc(w / 2 - r, -d / 2 + r, r, -Math.PI / 2, 0, false).lineTo(w / 2, d / 2 - r).absarc(w / 2 - r, d / 2 - r, r, 0, Math.PI / 2, false).lineTo(-w / 2 + r, d / 2).absarc(-w / 2 + r, d / 2 - r, r, Math.PI / 2, Math.PI, false).lineTo(-w / 2, -d / 2 + r).absarc(-w / 2 + r, -d / 2 + r, r, Math.PI, 1.5 * Math.PI, false)

// How long and deep each tub is at most, and how long at least
const TUBS = { built_in: [5.7, 2.6, 4], freestanding: [5.5, 2.9, 3.9], clawfoot: [5.3, 2.8, 3.9], corner: [4.6, 4.6, 3.5], jacuzzi: [6, 4.6, 4] }

// A tub `long` feet wide along the wall. `side` is where the corner is for a corner tub (-1 left, 1 right). `screen` adds glass against splashes.
export function tub(m, kind, long, deep, side = -1, screen = false) {
  if (kind === 'built_in') {
    const [w, d, tall] = [long, 2.5, 1.75]
    return [
      box(m.ceramic, -w / 2, 0, 0, w, 0.5, d), ...[0, d - 0.26].map((z) => box(m.ceramic, -w / 2, 0.4, z, w, tall - 0.4, 0.26, 0.08)), ...[-w / 2, w / 2 - 0.3].map((x) => box(m.ceramic, x, 0.4, 0, 0.3, tall - 0.4, d, 0.08)), box(m.water, -w / 2 + 0.25, 1.1, 0.2, w - 0.5, 0.04, d - 0.4),
      box(m.stone, -w / 2, 0, d, w, tall - 0.12, 0.08), box(m.wood, -0.5, tall, 0, 0.7, 0.07, d), ...bottles(m, -0.35, tall + 0.07, 0.5), ...(screen ? pane(m, side > 0 ? 0 : -w / 2, d - 0.15, w * 0.5, 0, 5.2).map((part) => { part.position.y += tall - 0.1; return part }) : []),
      pipe(m.metal, [[side * (w / 2 - 0.02), 2.3, d / 2], [side * (w / 2 - 0.55), 2.3, d / 2], [side * (w / 2 - 0.62), 2.1, d / 2]], 0.06),
    ]
  }
  if (kind === 'freestanding') return [...shell(m, long, 2.6, 1.9, 0.22).map((part) => { part.position.z -= 0.25; return part }), ...filler(m, side * (long / 2 - 0.9), 0.2), box(m.wood, -0.4, 1.96, 0.3, 0.6, 0.06, 2.5, 0.02), ...bottles(m, -0.3, 2.02, 1)]
  if (kind === 'clawfoot') {
    const y = 0.42
    const edge = Array.from({ length: 28 }, (_, i) => [Math.cos(i * 0.2244), Math.sin(i * 0.2244)]).map(([c, s]) => [c * long * 0.5, y + 1.7 * (1 + 0.16 * Math.abs(c) ** 3), 1.4 + s * 1.25])
    return [...shell(m, long, 2.5, 1.7, 0.16, y).map((part) => { part.position.z -= 0.15; return part }), pipe(m.ceramic, edge, 0.08, true),
      ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [turned(m.brass, a * long * 0.29, 0, 1.4 + b * 0.78, [[0, 0], [0.13, 0], [0.16, 0.1], [0.07, 0.22], [0.13, 0.5], [0, 0.62]], 1, 14)])), ...filler(m, side * (long / 2 - 0.8), 0.12).map((part) => { part.material = m.brass; return part })]
  }
  if (kind === 'corner') {
    // Square at the back and rounded towards the room
    const s = long
    const outline = (by, Kind) => new Kind().moveTo(-s / 2 + by, -by).lineTo(s / 2 - by, -by).lineTo(s / 2 - by, -s * 0.42).bezierCurveTo(s / 2 - by, -s * 0.8 + by, s * 0.3 - by, -s + by, -s * 0.08, -s + by).lineTo(-s / 2 + by, -s + by).closePath()
    const rim = outline(0, THREE.Shape)
    rim.holes.push(outline(0.5, THREE.Path))
    const up = (material, shape, y, thick) => flatShape(material, shape, y, thick).rotateY(Math.PI)
    const group = placed([up(m.stone, outline(0.05, THREE.Shape), 0, 1.6), up(m.ceramic, rim, 1.6, 0.16), up(m.ceramic, outline(0.5, THREE.Shape), 1.5, 0.12), up(m.water, outline(0.55, THREE.Shape), 1.62, 0.03), up(m.light, outline(0.03, THREE.Shape), 0.02, 0.05),
      ...[0.9, 1.6].map((x) => cylinder(m.metal, -s / 2 + x, 1.76, 0.22, 0.07, 0.25)), pipe(m.metal, [[-s / 2 + 1.25, 1.76, 0.22], [-s / 2 + 1.25, 2.3, 0.25], [-s / 2 + 1.25, 2.3, 0.75]], 0.05), ...bottles(m, -s / 2 + 0.25, 1.76, 1.6)], 0, 0)
    group.children.slice(0, 5).forEach((part) => part.scale.setX(-1))
    if (side > 0) group.scale.x = -1
    return [group]
  }
  // A whirlpool with jets, bubbles and a step
  const d = deep
  const rim = rounded(long, d - 0.1, 0.35)
  rim.holes.push(rounded(long - 1, d - 1.1, 0.7, THREE.Path))
  const at = (shape, material, y, thick) => { const mesh = flatShape(material, shape, y, thick); mesh.position.z = -d / 2; return mesh }
  return [
    at(rounded(long - 0.1, d - 0.2, 0.3), m.stone, 0, 1.75), at(rim, m.ceramic, 1.75, 0.2), at(rounded(long - 0.9, d - 1, 0.75), m.water, 1.78, 0.04), at(rounded(long, d - 0.1, 0.35), m.light, 0.04, 0.05), box(m.wood, -1.3, 0, d - 0.1, 2.6, 0.75, 1, 0.04),
    ...Array.from({ length: 34 }, (_, i) => ball(m.white, (pseudo(i) - 0.5) * (long - 1.6), 1.84, d / 2 + (pseudo(i + 0.5) - 0.5) * (d - 1.8), 0.035 + pseudo(i + 0.2) * 0.05)), ...[-0.35, 0, 0.35].map((x) => cylinder(m.metal, x, 1.95, 0.25, 0.06, 0.28)), box(m.black, long / 2 - 0.42, 1.95, d / 2 - 0.3, 0.3, 0.03, 0.6), ...bottles(m, -long / 2 + 0.2, 1.95, 0.3),
  ]
}

// ---- the whole room ----

const towels = (m) => [
  box(m.metal, -0.85, 4.05, 0.2, 1.7, 0.06, 0.06, 0.02), box(m.metal, -0.85, 4.02, 0, 0.06, 0.12, 0.24, 0.02), box(m.metal, 0.79, 4.02, 0, 0.06, 0.12, 0.24, 0.02),
  box(m.soft, -0.7, 2.5, 0.13, 0.82, 1.64, 0.2, 0.07), box(m.linen, 0.2, 2.95, 0.13, 0.5, 1.2, 0.2, 0.07),
]

const rail = (m) => [...[-0.8, 0.74].map((x) => box(m.metal, x, 2.2, 0.12, 0.07, 3.4, 0.07, 0.02)), ...[2.4, 2.9, 3.4, 3.9, 4.4, 4.9, 5.4].map((y) => box(m.metal, -0.78, y, 0.13, 1.56, 0.05, 0.05)), box(m.soft, -0.6, 3.1, 0.08, 0.95, 1.4, 0.2, 0.07)]

// A piece of solid wall. The dark sheet inside shows where the floor plan cuts it off.
const block = (m, shape, H) => [flatShape(m.wall, shape, 0, H), flatShape(m.lines, shape, CUT - 0.04, 0.01)]
const outlineOf = (points) => new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z)))

// Takes a corner off a square room. `x` and `z` point from the corner into the room.
function cornerWall(m, kind, [cx, cz], x, z, size, H) {
  const at = (a, b) => [cx + x * a, cz + z * b]
  const points = {
    l_shape: [[0, 0], [size, 0], [size, size * 1.25], [0, size * 1.25]], angled: [[0, 0], [size * 1.25, 0], [0, size * 1.25]],
    curved: [[0, 0], ...Array.from({ length: 13 }, (_, i) => [Math.cos((i * Math.PI) / 24) * size * 1.2, Math.sin((i * Math.PI) / 24) * size * 1.2])],
  }[kind].map(([a, b]) => at(a, b))
  return block(m, outlineOf(points), H)
}

const hits = (a, b) => a[0] < b[1] - 0.01 && a[1] > b[0] + 0.01 && a[2] < b[3] - 0.01 && a[3] > b[2] + 0.01

// Tries to find a place for everything: the first choices first, then going back. Each thing lists its possible places,
// with the floor it covers and the floor to keep free in front of it.
function fit(things, taken) {
  let tries = 30000
  const next = (k, placedSoFar) => {
    if (k === things.length) return placedSoFar.slice(taken.length)
    for (const place of things[k]) {
      if (tries-- < 0) return null
      if (placedSoFar.some((p) => (hits(p.area, place.area) && !(p.under && place.under)) || hits(p.area, place.clear) && !p.under || hits(p.clear, place.area) && !place.under)) continue
      const found = next(k + 1, [...placedSoFar, place])
      if (found) return found
    }
    return null
  }
  return next(0, taken)
}

export function bathroom(room, layout, style, m, H) {
  const whole = inset(room)
  const items = []
  const holes = gaps(room, layout)
  let r = whole
  const entries = Object.entries(holes).flatMap(([side, list]) => list.filter((g) => g.bottom < 1).map((g) => [side, g]))
  if (room.dressing) {
    // The door leads into a dressing room, and a wall with a doorway keeps the bathroom apart
    const z = whole.z0 + room.dressing - 0.5
    items.push(...dressing(m, { ...whole, z1: z }, entries[0]?.[0] ?? 'left', H))
    r = { ...whole, z0: z + 0.3 }
    entries.splice(0, entries.length, ['front', { start: (r.x0 + r.x1) / 2 - 1.2, end: (r.x0 + r.x1) / 2 + 1.2 }])
  }
  const W = r.x1 - r.x0
  const rect = (side, at, wide, deep) => ({
    front: [at - wide / 2, at + wide / 2, r.z0, r.z0 + deep], rear: [at - wide / 2, at + wide / 2, r.z1 - deep, r.z1], left: [r.x0, r.x0 + deep, at - wide / 2, at + wide / 2], right: [r.x1 - deep, r.x1, at - wide / 2, at + wide / 2],
  }[side])
  const doorways = entries.map(([side, g]) => ({ area: [0, 0, 0, 0], clear: rect(side, (g.start + g.end) / 2, g.end - g.start + 0.3, side === 'front' || side === 'rear' ? 2.5 : Math.min(2.6, W - 1.85)) }))
  const door = entries[0]?.[0]
  const place = (side, at, wide, deep, clear, make) => ({ area: rect(side, at, wide, deep), clear: rect(side, at, wide, deep + clear), items: () => against(r, side, at, make()) })
  // Every place along these walls, the ones nearest to the wet end first (or last, for `ahead`)
  const along = (sides, wide, deep, clear, make, { ahead = false, tall = false } = {}) => sides.flatMap((side) => {
    const across = side === 'front' || side === 'rear'
    const [a, b] = across ? [r.x0, r.x1] : [r.z0, r.z1]
    const count = Math.floor((b - a - wide) / 0.3 + 1.001)
    if (count < 1) return []
    const spots = Array.from({ length: count }, (_, i) => b - wide / 2 - i * 0.3).concat(a + wide / 2)
    if (ahead) spots.reverse()
    return spots.filter((at) => !tall || !holes[side].some((g) => g.bottom > 1 && at - wide / 2 < g.end && at + wide / 2 > g.start)).map((at) => place(side, at, wide, deep, clear, make))
  })
  const sides = door === 'left' ? ['right', 'left'] : ['left', 'right']

  // The wet end. A narrow room has the shower or tub right across it.
  const away = door === 'left' ? 1 : -1 // which way the wall without a door is
  const showers = (deep) => {
    if (W < (style.tub === 'none' ? 7 : 5.6)) return [-1, 1].map((s) => ({ ...place('rear', (r.x0 + r.x1) / 2, W, deep, 0, () => [tagged('shower', shower(m, style.shower, W, deep, H))]), clear: rect('rear', s > 0 ? r.x1 - 0.95 : r.x0 + 0.95, 1.9, deep + 1.6), under: true }))
    const wide = style.tub === 'none' ? Math.min(W * 0.6, 4.8) : Math.max(3, Math.min(W - 3, 4.2))
    // Seen from the room the rear wall runs from right to left, so the right corner has its open side at +1.
    return [away, -away].map((s) => place('rear', s > 0 ? r.x1 - wide / 2 : r.x0 + wide / 2, wide, deep, 1.6, () => [tagged('shower', shower(m, style.shower, wide, deep, H, s))]))
  }
  const [most, deepest, least] = TUBS[style.tub] ?? []
  const tubs = (scale, over) => {
    const long = least + (most - least) * scale
    const square = style.tub === 'corner'
    const deep = square ? long : style.tub === 'jacuzzi' ? 3.9 + 0.7 * scale : deepest
    const draw = (s, wide) => () => [tagged('tub', tub(m, style.tub, wide, deep, s, over && style.shower !== 'open')), ...(over ? [tagged('shower', overTub(m, style.shower, wide, deep, s, H))] : [])]
    const fill = Math.min(W, most)
    const across = [away, -away].map((s) => ({ ...place('rear', s > 0 ? r.x1 - fill / 2 : r.x0 + fill / 2, fill, square ? fill : deep, 1.2, draw(s > 0 ? -1 : 1, fill)) }))
    if (square || style.tub === 'jacuzzi') {
      const corners = (W >= long ? [away, -away] : []).map((s) => place('rear', s > 0 ? r.x1 - long / 2 : r.x0 + long / 2, long, deep, 1.2, draw(s > 0 ? -1 : 1, long)))
      const front = square ? [] : along(sides, long, deep, 1.2, draw(1, long))
      return [...(W < most ? across : []), ...corners, ...front]
    }
    return [...(over || W < 5.6 ? across.filter(() => W >= least) : []), ...along(sides, long, deep, 1.2, draw(1, long)), ...(over ? [] : across)]
  }

  const basins = { double: [5, 4.2], pedestal: [2, 1.9] }[style.vanity] ?? [3.4, 2.6, 2]
  const walls = [...sides, 'front', 'rear']
  const others = (small) => [
    along(walls, small ? 2.05 : 2.4, 2.65, 1.5, () => [tagged('toilet', toilet(m, style.toilet))], { tall: style.toilet === 'squat' }),
    basins.concat(style.vanity === 'double' ? [3.6] : []).slice(small ? 1 : 0).flatMap((wide) => along(walls, wide, 1.75, 1.6, () => vanity(m, style.vanity, style.mirror, wide - 0.1), { ahead: true, tall: true })),
    ...(style.closet === 'none' || room.dressing ? [] : [(small ? [[2.6, 1.3], [1.8, 1.3]] : [[4, 1.95], [2.6, 1.95]]).flatMap(([wide, deep]) => along(['front', ...sides], wide, deep, 1.5, () => {
      const closet = tagged('closet', WARDROBES.hinged(m, m.cabinet, wide - 0.1))
      closet.scale.z = deep / 2
      return [closet]
    }, { ahead: true, tall: true }))]),
  ]
  // Shaped rooms lose a corner. The first choices are at the front, away from the door.
  const shapes = (size) => (style.shape === 'rectangle' || !size ? [] : [[[away, 1], [-away, 1], [away, -1], [-away, -1]].map(([sx, sz]) => {
    const corner = [sx > 0 ? r.x1 : r.x0, sz > 0 ? r.z0 : r.z1]
    const reach = size * (style.shape === 'l_shape' ? 1 : 0.85)
    const area = [corner[0] - (sx > 0 ? reach : 0), corner[0] + (sx > 0 ? 0 : reach), corner[1] - (sz > 0 ? 0 : reach * 1.25), corner[1] + (sz > 0 ? reach * 1.25 : 0)]
    return { area, clear: area, under: true, items: () => tagged('shape', cornerWall(m, style.shape, corner, -sx, sz, size, H)) }
  })])

  const wet = style.shower !== 'none'
  const bath = style.tub !== 'none'
  const plans = [
    ...(wet && bath ? [3.4, 2.9].flatMap((deep) => [1, 0.5, 0].map((scale) => [showers(deep), tubs(scale, false)])) : []),
    ...(bath ? [1, 0.5, 0].map((scale) => [tubs(scale, wet)]) : []), ...(wet && !bath ? [3.6, 3.1, 2.7].map((deep) => [showers(deep)]) : []), ...(wet ? [[showers(2.7)]] : []), [],
  ]
  let found = null
  for (const size of [Math.min(W * 0.34, 2.2), 1.25, 0]) for (const small of [false, true]) for (const plan of plans) found ??= plan.length || !(wet || bath) ? fit([...shapes(size), ...plan, ...others(small)], doorways) : null
  found ??= fit(others(true).slice(0, 2), doorways) ?? []
  items.push(...found.map((p) => p.items()))

  // Small things wherever there is space left
  const used = [...doorways, ...found]
  const spare = (options) => options.find((p) => !used.some((q) => hits(q.area, p.area) || hits(q.clear, p.area) && p.deep))
  for (const options of [along(['right', 'left', 'front', 'rear'], 1.9, 0.4, 0.8, () => (style.vanity === 'floating' || style.toilet === 'smart' ? rail(m) : towels(m)), { tall: true }), along([...sides, 'front'], 1.3, 1.2, 0, () => [turned(m.rattan, 0, 0, 0.62, [[0, 0], [0.42, 0], [0.52, 1.5], [0.46, 1.6], [0, 1.56]]), box(m.soft, -0.3, 1.5, 0.35, 0.62, 0.22, 0.55, 0.08)]).map((p) => ({ ...p, deep: true }))]) {
    const p = spare(options)
    if (!p) continue
    used.push(p)
    items.push(p.items())
  }
  const middle = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]
  const mat = [[0, 0.5], [0, 1], [0.6, 0.5], [-0.6, 0.5], [0, -0.5], [0, 0]].map(([dx, dz]) => [middle[0] + dx, middle[1] + dz]).find(([x, z]) => !found.some((p) => hits(p.area, [x - 0.9, x + 0.9, z - 0.65, z + 0.65])))
  if (mat) items.push(box(m.soft, mat[0] - 0.9, 0.01, mat[1] - 0.65, 1.8, 0.07, 1.3, 0.03))
  items.push(cylinder(m.white, middle[0], H - 0.06, middle[1], 0.55, 0.06), cylinder(m.lamp, middle[0], H - 0.1, middle[1], 0.46, 0.05))
  if (room.dressing) {
    // The wall between, with its doorway
    const [a, b, z] = [entries[0][1].start, entries[0][1].end, r.z0 - 0.3]
    const slab = (x0, x1, low, high) => [box(m.wall, x0, low, z, x1 - x0, high - low, 0.3), ...(low < CUT ? [box(m.lines, x0 + 0.01, CUT - 0.04, z + 0.01, x1 - x0 - 0.02, 0.01, 0.28)] : [])]
    items.push(...slab(r.x0, a, 0, H), ...slab(b, r.x1, 0, H), ...slab(a, b, 7.2, H), ...[a - 0.12, b - 0.06].map((x) => box(m.skirting, x, 0, z - 0.06, 0.18, 7.2, 0.42)), box(m.skirting, a - 0.12, 7.2, z - 0.06, b - a + 0.24, 0.18, 0.42))
  }
  return items
}

// A shower on the wall above a tub
const overTub = (m, kind, wide, deep, side, H) => [placed(kind === 'rain' ? rainShower(m, H) : handShower(m), (side * wide) / 2, Math.min(deep / 2, 1.3), (side * Math.PI) / 2)]

// Open wardrobes around a mirror and a seat. The bathroom is on the far side.
function dressing(m, r, door, H) {
  const far = door === 'left' ? 'right' : 'left'
  const [w, d] = [r.x1 - r.x0, r.z1 - r.z0]
  const x = (r.x0 + r.x1) / 2
  return [
    tagged('closet', [against(r, 'front', x, WARDROBES.open(m, m.wood, w - 0.1)), ...(d > 4.4 ? [against(r, far, r.z0 + 1.95 + (d - 2.1) / 2, WARDROBES.mirror(m, m.wood, d - 2.2))] : [])]),
    ...(w > 6 ? [turned(m.accent, x - (far === 'right' ? 0.6 : -0.6), 0, r.z0 + 3.7, [[0, 0], [0.7, 0], [0.8, 0.2], [0.8, 1.2], [0.7, 1.42], [0, 1.46]])] : []), cylinder(m.white, x, H - 0.06, (r.z0 + r.z1) / 2, 0.55, 0.06), cylinder(m.lamp, x, H - 0.1, (r.z0 + r.z1) / 2, 0.46, 0.05),
  ]
}
