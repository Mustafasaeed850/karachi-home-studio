// Kitchens. Units are made in a row along x with their backs at z = 0, then stood against a wall.
import * as THREE from 'three'
import { against, ball, beam, box, cylinder, flipped, foliage, gaps, inset, pipe, placed, spans, tagged, tint, turned } from './parts.js'

const DEPTH = 2
const TOP = 2.95 // worktop height

// ---- doors and drawers ----

// One cupboard or drawer front, `z` being the face it is fixed to
function front(m, material, style, x, y, w, h, z, drawer) {
  const [a, b, wide, tall] = [x + 0.025, y + 0.025, w - 0.05, h - 0.05]
  const short = drawer || tall < 1.2
  const sheet = box(material, a, b, z, wide, tall, 0.08, 0.02)
  if (style === 'flat' || style === 'gloss') return [sheet, box(style === 'flat' ? m.dark : m.metal, a, b + tall - 0.09, z + 0.06, wide, 0.09, 0.04)]
  if (style === 'two_tone') return [sheet, short ? box(m.brass, a + wide / 2 - 0.35, b + tall - 0.24, z + 0.1, 0.7, 0.06, 0.09, 0.02) : box(m.brass, a + wide - 0.2, b + tall / 2 - 0.4, z + 0.1, 0.06, 0.8, 0.09, 0.02)]
  const rim = Math.min(0.24, tall * 0.25)
  const [c, d, across, up] = [a + rim, b + rim, wide - 2 * rim, tall - 2 * rim]
  const metal = style === 'raised' || style === 'beadboard' ? m.brass : m.metal
  const items = [
    ...[a, a + wide - rim].map((at) => box(material, at, b, z, rim, tall, 0.09, 0.015)), ...[b, b + tall - rim].map((at) => box(material, c, at, z, across, rim, 0.09, 0.015)), box(material, c, d, z, across, up, 0.035),
    short ? box(metal, a + wide / 2 - 0.28, b + tall - rim * 0.7, z + 0.09, 0.56, 0.07, 0.1, 0.03) : cylinder(metal, a + wide - rim / 2, b + tall - 0.6, z + 0.14, 0.06, 0.12),
  ]
  if (style === 'raised' && up > 0.3) items.push(box(material, c + 0.07, d + 0.07, z + 0.02, across - 0.14, up - 0.14, 0.075, 0.035))
  if (style === 'beadboard') {
    const count = Math.max(2, Math.round(across / 0.19))
    for (let i = 0; i < count; i++) items.push(box(material, c + (i * across) / count + 0.012, d, z + 0.02, across / count - 0.024, up, 0.04, 0.015))
  }
  if (style === 'louvre') {
    const count = Math.max(2, Math.round(up / 0.17))
    for (let i = 0; i < count; i++) items.push(beam(material, [c, d + ((i + 0.5) * up) / count, z + 0.05], [c + across, d + ((i + 0.5) * up) / count, z + 0.05], 0.035, up / count + 0.03))
  }
  return items
}

// Floor units from a to b, without their worktop
function units(m, style, a, b) {
  const items = [box(m.dark, a, 0, 0.1, b - a, 0.32, DEPTH - 0.35), box(m.cabinet, a, 0.32, 0, b - a, 2.5, DEPTH - 0.1)]
  if (b - a < 0.6) return items
  const count = Math.max(1, Math.round((b - a) / 1.75))
  const each = (b - a) / count
  for (let i = 0; i < count; i++) {
    const x = a + i * each
    if (i % 3 === 1 || (count === 1 && each < 2)) for (const [y, h] of [[0.36, 1], [1.38, 0.85], [2.25, 0.54]]) items.push(...front(m, m.cabinet, style, x, y, each, h, DEPTH - 0.1, true))
    else items.push(...front(m, m.cabinet, style, x, 0.36, each, 2.43, DEPTH - 0.1))
  }
  return items
}

// ---- sink, cookers and hoods ----

function sink(m, x) {
  const [w, d, low] = [1.9, 1.33, TOP - 0.62]
  return [
    box(m.metal, x - w / 2, low, 0.42, w, 0.04, d), box(m.metal, x - w / 2, low, 0.42, 0.05, 0.64, d), box(m.metal, x + w / 2 - 0.05, low, 0.42, 0.05, 0.64, d),
    box(m.metal, x - w / 2, low, 0.42, w, 0.64, 0.05), box(m.metal, x - w / 2, low, 0.42 + d - 0.05, w, 0.64, 0.05),
    cylinder(m.dark, x, low + 0.04, 1.1, 0.11, 0.02), cylinder(m.metal, x, TOP, 0.24, 0.11, 0.1),
    pipe(m.metal, [[x, TOP, 0.24], [x, 3.95, 0.24], [x, 4.28, 0.5], [x, 4.16, 0.84], [x, 3.92, 0.88]], 0.05),
    box(m.metal, x + 0.1, TOP + 0.16, 0.2, 0.36, 0.05, 0.07, 0.02),
    cylinder(m.painted, x + 0.75, TOP, 0.22, 0.09, 0.42),
  ].map((part) => (part.material === m.painted ? tint(part, '#7fb98a') : part))
}

function hob(m, x) {
  const items = [box(m.screen, x - 1.15, TOP, 0.32, 2.3, 0.05, 1.5, 0.02)]
  for (const [dx, dz, size] of [[-0.6, 0.72, 0.3], [0.55, 0.72, 0.24], [-0.6, 1.42, 0.22], [0.55, 1.42, 0.3]]) {
    items.push(cylinder(m.black, x + dx, TOP + 0.05, dz, size * 0.6, 0.07), box(m.black, x + dx - size, TOP + 0.12, dz - 0.025, size * 2, 0.04, 0.05), box(m.black, x + dx - 0.025, TOP + 0.12, dz - size, 0.05, 0.04, size * 2))
  }
  for (let i = 0; i < 4; i++) items.push(cylinder(m.metal, x - 0.45 + i * 0.3, TOP + 0.05, 1.68, 0.065, 0.06))
  // A pot left on the back burner
  items.push(turned(m.metal, x - 0.6, TOP + 0.16, 0.72, [[0, 0], [0.38, 0], [0.42, 0.05], [0.42, 0.5], [0.45, 0.52], [0.3, 0.6], [0, 0.63]]), cylinder(m.black, x - 0.6, TOP + 0.78, 0.72, 0.06, 0.1))
  return items
}

// Induction rings on black glass
const induction = (m, x) => [box(m.screen, x - 1.2, TOP, 0.32, 2.4, 0.04, 1.5, 0.02), ...[[-0.6, 0.72, 0.34], [0.55, 0.72, 0.26], [-0.6, 1.4, 0.26], [0.55, 1.4, 0.34]].flatMap(([dx, dz, r]) => [cylinder(m.metal, x + dx, TOP + 0.04, dz, r, 0.004), cylinder(m.screen, x + dx, TOP + 0.042, dz, r - 0.03, 0.005)])]
const window = (m, x, y, w, h, z, steel) => [box(steel, x, y, z, w, h, 0.1, 0.03), box(m.screen, x + 0.18, y + 0.22, z + 0.09, w - 0.36, h - 0.75, 0.03), pipe(m.metal, [[x + 0.2, y + h - 0.28, z + 0.22], [x + w - 0.2, y + h - 0.28, z + 0.22]], 0.045)]
const burners = (m, x, count) => Array.from({ length: count }, (_, i) => {
  const [dx, dz] = [-0.8 + (Math.floor(i / 2) * 1.6) / (count / 2 - 1), i % 2 ? 1.45 : 0.7]
  return [cylinder(m.black, x + dx, TOP + 0.03, dz, 0.18, 0.07), box(m.black, x + dx - 0.34, TOP + 0.1, dz - 0.025, 0.68, 0.045, 0.05), box(m.black, x + dx - 0.025, TOP + 0.1, dz - 0.34, 0.05, 0.045, 0.68)]
}).flat()

// Each cooker takes 2.6 ft of the run. The first two sit below the worktop and the others stand on their own.
const COOKERS = {
  built_in: (m, x) => [...window(m, x - 1.27, 0.42, 2.54, 2.35, DEPTH - 0.08, m.metal), ...[-0.5, 0, 0.5].map((dx) => cylinder(m.black, x + dx, 2.55, DEPTH + 0.06, 0.07, 0.1)), ...hob(m, x)],
  black: (m, x) => [...window(m, x - 1.27, 0.42, 2.54, 2.35, DEPTH - 0.08, m.screen), box(m.light, x - 0.3, 2.56, DEPTH + 0.02, 0.6, 0.09, 0.01), ...induction(m, x)],
  range(m, x) {
    const knobs = Array.from({ length: 7 }, (_, i) => { const knob = cylinder(m.black, 0, 0, 0, 0.09, 0.14); knob.rotation.x = Math.PI / 2; knob.position.set(x - 1.02 + i * 0.34, 2.6, -DEPTH - 0.22); return knob })
    return [box(m.dark, x - 1.2, 0, 0.1, 2.4, 0.4, 1.7), box(m.metal, x - 1.27, 0.35, 0, 2.54, TOP - 0.35, DEPTH + 0.1, 0.03), ...window(m, x - 1.22, 0.75, 2.44, 1.6, DEPTH + 0.08, m.metal), box(m.metal, x - 1.22, 0.4, DEPTH + 0.08, 2.44, 0.3, 0.08, 0.02), box(m.metal, x - 1.27, 2.42, DEPTH, 2.54, 0.4, 0.2, 0.05), ...knobs,
      box(m.dark, x - 1.2, TOP - 0.01, 0.2, 2.4, 0.05, 1.7), box(m.metal, x - 1.27, TOP, 0, 2.54, 0.35, 0.12, 0.02), ...burners(m, x, 6)]
  },
  // Coloured enamel with chrome handles and round corners
  retro(m, x) {
    const dials = Array.from({ length: 5 }, (_, i) => { const dial = turned(m.metal, 0, 0, 0, [[0, 0], [0.12, 0], [0.11, 0.08], [0, 0.1]], 1, 16); dial.rotation.x = -Math.PI / 2; dial.position.set(x - 0.9 + i * 0.45, 2.55, -DEPTH - 0.14); return dial })
    return [...[-1.05, 0.9].flatMap((dx) => [0.2, 1.6].map((z) => cylinder(m.metal, x + dx + 0.08, 0, z, 0.09, 0.4))), box(m.cabinet, x - 1.28, 0.36, 0, 2.56, TOP - 0.4, DEPTH + 0.12, 0.16), box(m.linen, x - 1.3, TOP - 0.08, 0, 2.6, 0.1, DEPTH + 0.16, 0.04), ...dials,
      ...[[-1.12, 1.3], [0.28, 0.84]].flatMap(([dx, w]) => [box(m.cabinet, x + dx, 0.6, DEPTH + 0.08, w, 1.65, 0.12, 0.07), box(m.screen, x + dx + 0.2, 0.95, DEPTH + 0.18, w - 0.4, 0.7, 0.03, 0.02), pipe(m.metal, [[x + dx + 0.14, 2.05, DEPTH + 0.3], [x + dx + w - 0.14, 2.05, DEPTH + 0.3]], 0.05)]), box(m.metal, x - 1.28, 2.3, DEPTH + 0.1, 2.56, 0.05, 0.04), ...burners(m, x, 4)]
  },
}
const standing = (oven) => oven === 'range' || oven === 'retro'

// An oven and a microwave at eye level in a tall cupboard
const TOWER = 2.35
const tower = (m, style) => [
  tagged('cabinets', [box(m.dark, -1.1, 0, 0.1, 2.2, 0.32, DEPTH - 0.35), box(m.cabinet, -TOWER / 2, 0.32, 0, TOWER, 7.06, DEPTH - 0.1), ...front(m, m.cabinet, style, -TOWER / 2, 0.36, TOWER, 2, DEPTH - 0.1), ...front(m, m.cabinet, style, -TOWER / 2, 5.75, TOWER, 1.6, DEPTH - 0.1)]),
  tagged('oven', [...window(m, -1.05, 2.42, 2.1, 1.95, DEPTH - 0.06, m.metal), box(m.metal, -1.05, 4.45, DEPTH - 0.06, 2.1, 1.2, 0.1, 0.03), box(m.screen, -0.95, 4.55, DEPTH + 0.03, 1.4, 1, 0.03), box(m.light, 0.56, 5.3, DEPTH + 0.04, 0.35, 0.12, 0.01)]),
]

const HOODS = {
  chimney: (m, x, H) => [box(m.metal, x - 1.2, 5.35, 0, 2.4, 0.28, 1.6, 0.04), box(m.metal, x - 0.9, 5.63, 0, 1.8, 0.3, 1.25, 0.04), box(m.metal, x - 0.45, 5.9, 0, 0.9, H - 5.9, 0.85), box(m.lamp, x - 0.7, 5.32, 0.7, 0.4, 0.04, 0.2), box(m.lamp, x + 0.3, 5.32, 0.7, 0.4, 0.04, 0.2)],
  // A sheet of black glass leaning out from the wall
  angled(m, x, H) {
    const sheet = box(m.screen, x - 1.25, 5.15, 0.5, 2.5, 1.9, 0.09, 0.02)
    sheet.rotation.x = 0.62
    return [sheet, box(m.black, x - 1.1, 5.3, 0, 2.2, 1.1, 0.7), box(m.black, x - 0.5, 6.3, 0, 1, H - 6.3, 0.7), box(m.light, x - 0.8, 5.27, 0.45, 1.6, 0.04, 0.08)]
  },
  // A glass canopy that curves down over the cooker
  curved(m, x, H) {
    const arc = new THREE.Shape()
    arc.absarc(0, 4.6, 1.75, 0.35, Math.PI / 2, false).absarc(0, 4.6, 1.68, Math.PI / 2, 0.35, true)
    const glass = new THREE.Mesh(new THREE.ExtrudeGeometry(arc, { depth: 2.5, bevelEnabled: false, curveSegments: 18 }).rotateY(Math.PI / 2), m.stepGlass)
    glass.position.set(x - 1.25, 0, 0)
    return [glass, box(m.metal, x - 0.9, 5.75, 0, 1.8, 0.4, 1, 0.05), cylinder(m.metal, x, 6.1, 0.55, 0.42, H - 6.1), box(m.lamp, x - 0.5, 5.72, 0.4, 1, 0.04, 0.2)]
  },
  // Behind a cupboard door, with only a slim edge showing
  hidden: (m, x) => [box(m.metal, x - 1.2, 4.75, 0, 2.4, 0.1, 1.4, 0.02), box(m.light, x - 0.8, 4.73, 0.6, 1.6, 0.03, 0.1)],
}

export const hood = (m, kind, x, H) => [tagged('hood', HOODS[kind](m, x, H))]

// ---- whole runs ----

// Floor units under one worktop. `sink` and `cook` say where those go.
export function counter(m, style, length, { sink: wet, cook } = {}) {
  const [x0, x1] = [-length / 2, length / 2]
  const [cupboards, top, cooker] = [[], [], []]
  const fixed = [...(wet === undefined ? [] : [[wet - 1, wet + 1, 'sink']]), ...(cook === undefined ? [] : [[cook - 1.3, cook + 1.3, 'cook']])].sort((p, q) => p[0] - q[0])
  let x = x0
  for (const [a, b, what] of [...fixed, [x1, x1]]) {
    if (a - x > 0.02) {
      cupboards.push(...units(m, style.cabinets, x, a))
      top.push(box(m.stone, x, 2.82, 0, a - x, 0.13, DEPTH + 0.08, 0.02))
    }
    if (what === 'sink') {
      cupboards.push(box(m.dark, a, 0, 0.1, 2, 0.32, DEPTH - 0.35), box(m.cabinet, a, 0.32, 0, 2, 1.95, DEPTH - 0.1), box(m.cabinet, a, 2.2, 1.75, 2, 0.62, 0.15), ...[a, a + 1].flatMap((at) => front(m, m.cabinet, style.cabinets, at, 0.36, 1, 2.43, DEPTH - 0.1)))
      top.push(box(m.stone, a, 2.82, 0, 2, 0.13, 0.42), box(m.stone, a, 2.82, 1.75, 2, 0.13, 0.33), ...[a, b - 0.05].map((at) => box(m.stone, at, 2.82, 0.42, 0.05, 0.13, 1.33)), ...sink(m, wet))
    }
    if (what === 'cook') {
      cooker.push(...COOKERS[style.oven](m, cook))
      if (!standing(style.oven)) {
        cupboards.push(box(m.dark, a, 0, 0.1, 2.6, 0.42, DEPTH - 0.35), box(m.cabinet, a, 0.32, 0, 2.6, 2.5, DEPTH - 0.12))
        top.push(box(m.stone, a, 2.82, 0, 2.6, 0.13, DEPTH + 0.08, 0.02))
      }
    }
    x = b
  }
  return [tagged('cabinets', cupboards), tagged('worktop', top), tagged('oven', cooker), tagged('backsplash', [box(m.splash, x0, TOP, 0, length, 1.88, 0.05), ...(cook === undefined ? [] : [box(m.splash, cook - 1.3, TOP + 1.88, 0, 2.6, 0.7, 0.045)])])]
}

// Wall units with a strip of light underneath. Glass doors show the crockery behind them.
export function wallUnits(m, style, from, to) {
  const [y, tall, deep, length] = [4.85, 2.45, 1.15, to - from]
  const count = Math.max(1, Math.round(length / 1.6))
  const each = length / count
  const items = [box(m.light, from + 0.1, y - 0.05, 0.75, length - 0.2, 0.04, 0.08), box(m.upper, from, y + tall, 0, length, 0.12, deep + 0.12)]
  const open = style === 'glass'
  if (open) {
    items.push(box(m.upper, from, y, 0, length, tall, 0.06), box(m.upper, from, y, 0, length, 0.07, deep), box(m.white, from, y + tall / 2, 0, length, 0.05, deep - 0.1), box(m.light, from + 0.1, y + tall - 0.05, 0.3, length - 0.2, 0.04, 0.06))
    for (let i = 0; i <= count; i++) items.push(box(m.upper, from + i * each - (i ? 0.06 : 0), y, 0, 0.06, tall, deep))
  } else items.push(box(m.upper, from, y, 0, length, tall, deep))
  for (let i = 0; i < count; i++) {
    const x = from + i * each
    if (!open) {
      items.push(...front(m, m.upper, style, x, y + 0.02, each, tall - 0.04, deep))
      continue
    }
    const [a, wide] = [x + 0.03, each - 0.06]
    items.push(box(m.upper, a, y, deep, 0.13, tall, 0.07), box(m.upper, a + wide - 0.13, y, deep, 0.13, tall, 0.07), box(m.upper, a, y, deep, wide, 0.13, 0.07),
      box(m.upper, a, y + tall - 0.13, deep, wide, 0.13, 0.07), box(m.railGlass, a + 0.13, y + 0.13, deep + 0.02, wide - 0.26, tall - 0.26, 0.02), cylinder(m.brass, a + wide - 0.07, y + 0.4, deep + 0.1, 0.05, 0.1))
    for (const level of [y + 0.07, y + tall / 2 + 0.05]) {
      for (let k = 0; k < 3; k++) items.push(turned(k % 2 ? m.ceramic : m.painted, a + 0.32 + k * ((wide - 0.64) / 2), level, 0.55, [[0, 0], [0.09, 0], [0.16, 0.22], [0.17, 0.4], [0.15, 0.4], [0, 0.06]], 1, 14))
    }
  }
  return [tagged('cabinets', items.map((part) => (part.material === m.painted ? tint(part, '#8fb0b0') : part)))]
}

export const fridge = (m, x) => [
  box(m.dark, x - 1.35, 0, 0.1, 2.7, 0.2, 2), box(m.metal, x - 1.38, 0.2, 0.05, 2.76, 6, 2.05, 0.05),
  box(m.metal, x - 1.36, 0.24, 2.12, 1.345, 5.92, 0.16, 0.06), box(m.metal, x + 0.015, 0.24, 2.12, 1.345, 5.92, 0.16, 0.06),
  box(m.screen, x - 1.02, 3.1, 2.26, 0.66, 1.15, 0.05, 0.03), box(m.black, x - 0.12, 2, 2.3, 0.06, 2.6, 0.08, 0.02), box(m.black, x + 0.07, 2, 2.3, 0.06, 2.6, 0.08, 0.02),
]

// Things left out on the worktop
function clutter(m, x, kind) {
  const paint = (part, colour) => tint(part, colour)
  if (kind === 0) return [turned(m.metal, x, TOP, 0.7, [[0, 0], [0.32, 0], [0.34, 0.1], [0.24, 0.62], [0.1, 0.7], [0, 0.72]]), pipe(m.black, [[x + 0.26, TOP + 0.62, 0.7], [x + 0.5, TOP + 0.55, 0.7], [x + 0.48, TOP + 0.15, 0.7]], 0.045)]
  if (kind === 1) {
    return [turned(m.wood, x, TOP, 0.9, [[0, 0], [0.2, 0], [0.5, 0.3], [0.52, 0.34], [0.44, 0.3], [0, 0.1]]),
      ...[['#d8453a', 0.14, 0.05], ['#e8a33b', -0.17, 0.06], ['#7fae3f', 0, -0.17], ['#d8453a', -0.02, 0.2]].map(([colour, dx, dz]) => paint(ball(m.painted, x + dx, TOP + 0.36, 0.9 + dz, 0.15), colour))]
  }
  return [0, 0.34, 0.66].flatMap((dx, i) => [paint(cylinder(m.painted, x + dx, TOP, 0.45, 0.14, 0.5 - i * 0.09), ['#efe7d6', '#c9793f', '#5d7a52'][i]), cylinder(m.wood, x + dx, TOP + 0.5 - i * 0.09, 0.45, 0.15, 0.07)])
}

const stool = (m, x, z) => [box(m.accent, x - 0.62, 2.05, z, 1.24, 0.22, 1.15, 0.1), box(m.accent, x - 0.6, 2.2, z - 0.07, 1.2, 0.95, 0.14, 0.06), box(m.black, x - 0.5, 0.75, z + 0.55, 1, 0.06, 0.06), ...[[-0.52, 0.1], [0.46, 0.1], [-0.52, 0.95], [0.46, 0.95]].map(([dx, dz]) => box(m.black, x + dx, 0, z + dz, 0.07, 2.05, 0.07))]
const pendants = (m, w, z, H) => (w > 5 ? [-w / 3.4, w / 3.4] : [0]).flatMap((x) => [cylinder(m.black, x, 6.5, z, 0.018, H - 6.5), turned(m.brass, x, 5.7, z, [[0.5, 0], [0.46, 0.22], [0.22, 0.62], [0.07, 0.8], [0, 0.82]]), turned(m.lamp, x, 5.72, z, [[0, 0], [0.42, 0], [0.36, 0.12], [0, 0.14]])])

// Cupboards you can walk around, `w` wide and facing +z, with stools on the other side. One end of a peninsula meets a wall.
export function island(m, style, w, H, { sit = true, deep = 2.1 } = {}) {
  const items = [tagged('cabinets', [box(m.dark, -w / 2 + 0.1, 0, 0.2, w - 0.2, 0.32, deep - 0.2), box(m.cabinet, -w / 2, 0.32, 0, w, 2.5, deep), ...Array.from({ length: Math.max(2, Math.round(w / 1.7)) }, (_, i, all = Math.max(2, Math.round(w / 1.7))) => front(m, m.cabinet, style.cabinets, -w / 2 + (i * w) / all, 0.36, w / all, 2.43, deep)).flat()]),
    tagged('worktop', [box(m.stone, -w / 2 - 0.15, 2.82, sit ? -0.9 : -0.1, w + 0.3, 0.16, deep + (sit ? 1.1 : 0.3), 0.03), box(m.stone, -w / 2 - 0.15, 0, -0.1, 0.14, 2.82, deep + 0.2), box(m.stone, w / 2 + 0.01, 0, -0.1, 0.14, 2.82, deep + 0.2)])]
  const seats = sit ? Math.max(1, Math.floor(w / 1.9)) : 0
  const extras = [...Array.from({ length: seats }, (_, i) => stool(m, -w / 2 + ((i + 0.5) * w) / seats, -1.95)).flat(), ...pendants(m, w, 0.7, H)]
  extras.push(turned(m.ceramic, w * 0.28, 2.98, 0.6, [[0, 0], [0.2, 0], [0.3, 0.3], [0.16, 0.62], [0.2, 0.72]]), foliage(m.leaf, w * 0.28, 4, 0.6, 0.45, 40, 0.18, 9))
  return [...items, tagged('layout', extras)]
}
// A small round table for breakfast
const breakfast = (m, x, z, H) => tagged('layout', [
  turned(m.stone, x, 2.4, z, [[0, 0], [1.55, 0], [1.6, 0.07], [1.55, 0.14], [0, 0.14]], 1, 40), turned(m.black, x, 0, z, [[0, 0], [0.85, 0], [0.8, 0.08], [0.12, 0.3], [0.1, 2.4], [0, 2.4]]), cylinder(m.ceramic, x, 2.54, z, 0.16, 0.45), foliage(m.flower, x, 3.2, z, 0.32, 30, 0.13, 4),
  ...[0.6, 2.7, 4.8].map((turn) => placed([box(m.fabricLight, -0.7, 1.4, -0.1, 1.4, 0.22, 1.4, 0.1), box(m.fabricLight, -0.7, 1.5, -0.2, 1.4, 1.5, 0.18, 0.08), ...[[-0.6, 0], [0.5, 0], [-0.6, 1.1], [0.5, 1.1]].map(([a, b]) => box(m.black, a, 0, b, 0.09, 1.42, 0.09))], x + Math.sin(turn) * 2.5, z - Math.cos(turn) * 2.5, turn)),
  cylinder(m.black, x, 6.4, z, 0.018, H - 6.4), turned(m.lamp, x, 5.6, z, [[0, 0], [0.62, 0.1], [0.7, 0.4], [0.3, 0.75], [0, 0.8]]),
])

// The kitchen has its own room, with the outside wall at the rear and the way in at the front.
export function kitchen(room, layout, style, m, H) {
  const r = inset(room)
  const [a, b] = spans(room, layout, 'rear')[0] ?? [r.x1, r.x1]
  if (b < r.x1 - 0.5 && a < r.x0 + 0.5) {
    // The back door is at the right end, so the units go round the other corner.
    const group = placed(kitchen(...flipped(room, layout, true, false), style, m, H), 0, 0)
    group.scale.x = -1
    return [group]
  }
  const W = r.x1 - r.x0
  const items = []
  const doors = gaps(room, layout).front.filter((g) => g.bottom < 1)
  const start = { left: r.z0 + (doors.some((g) => g.start < r.x0 + 2.5) ? 3 : 0.1), right: r.z0 + (doors.some((g) => g.end > r.x1 - 2.5) ? 3 : 0.1) }
  // A run along a wall from one place to another, measured like the room. Tall things come first, then the counter.
  const run = (side, from, to, { cold, sink: wet, cook } = {}) => {
    const least = (wet === undefined ? 0 : 2.4) + (cook === undefined ? 0 : 3)
    if (cold && to - from - 2.86 > least) {
      items.push(against(r, side, from + 1.42, fridge(m, 0)))
      from += 2.86
    }
    if (cook !== undefined && style.oven === 'built_in' && to - from - TOWER > Math.max(least, 4)) {
      items.push(against(r, side, from + TOWER / 2, tower(m, style.cabinets)))
      from += TOWER
    }
    const [length, mid, sign] = [to - from, (from + to) / 2, side === 'right' ? 1 : -1]
    const within = (at, half) => sign * (Math.min(Math.max(at, from + half + 0.05), to - half - 0.05) - mid)
    const hot = cook === undefined ? undefined : within(from + length * cook, 1.3)
    const bowl = wet === undefined ? undefined : within(typeof wet === 'number' ? wet : from + length * 0.28, 1)
    items.push(against(r, side, mid, counter(m, style, length, { sink: bowl, cook: hot })))
    if (length > 3.4) items.push(against(r, side, mid, clutter(m, sign * (length / 2 - 0.65), cook === undefined ? 0 : 1)))
    const free = spans(room, layout, side, true).map(([p, q]) => [p - mid, q - mid].map((v) => v * sign).sort((p1, q1) => p1 - q1))
    const hoodFits = hot !== undefined && free.some(([p, q]) => p < hot - 1.2 && q > hot + 1.2)
    if (hoodFits) items.push(against(r, side, mid, hood(m, style.hood, hot, H)))
    const zones = hot === undefined || style.hood === 'hidden' ? [[-length / 2, length / 2]] : [[-length / 2, hot - 1.3], [hot + 1.3, length / 2]]
    for (const [low, high] of zones) for (const [p, q] of free) if (Math.min(high, q) - Math.max(low, p) > 1.1) items.push(against(r, side, mid, wallUnits(m, style.cabinets, Math.max(low, p), Math.min(high, q))))
  }
  const view = gaps(room, layout).rear.filter((g) => g.bottom > 1).sort((p, q) => q.end - q.start - (p.end - p.start))[0]
  const under = view ? (view.start + view.end) / 2 : (a + b) / 2
  const corner = b - a > 3.2 // enough wall beside the back door for the sink
  const kind = (style.layout === 'galley' && W < 7.2) || (style.layout === 'u_shape' && W < 8.4) ? 'l_shape' : style.layout
  const back = corner ? r.z1 - DEPTH : r.z1

  if (kind === 'one_wall') {
    if (b - a > 9) run('rear', a, b, { cold: true, sink: under, cook: 0.75 })
    else run('right', start.right, r.z1, { cold: true, sink: true, cook: 0.72 })
  } else if (kind === 'galley') {
    run('right', start.right, r.z1, { cold: true, cook: 0.5 })
    run('left', start.left, r.z1, { sink: true })
  } else {
    if (corner) run('rear', kind === 'peninsula' && b - a > 8.4 ? a + 2.86 : a, b, { sink: under })
    if (kind === 'peninsula') {
      // The counter turns back into the room, with stools on the far side
      const z0 = Math.max(start.right, r.z0 + 3.4)
      run('right', z0, back, { cook: 0.55, sink: corner ? undefined : true })
      const w = Math.min(W - 3.4, 6.5)
      items.push(against({ z0: z0 + 0.1 }, 'front', r.x1 - w / 2 - 0.16, island(m, style, w, H, { deep: 1.9 })))
      if (corner && b - a > 8.4) items.push(against(r, 'rear', a + 1.42, fridge(m, 0)))
      else items.push(against(r, 'left', start.left + 1.42, fridge(m, 0)))
    } else {
      run('right', start.right, back, { cold: kind !== 'u_shape', cook: 0.5, sink: corner ? undefined : true })
      if (kind === 'u_shape') run('left', start.left, back, { cold: true })
    }
  }
  // The middle of the floor
  const [x0, x1] = [r.x0 + (kind === 'u_shape' || kind === 'galley' ? DEPTH : 0), r.x1 - (kind === 'one_wall' && b - a > 9 ? 0 : DEPTH)]
  const z1 = kind === 'galley' || (kind === 'one_wall' && b - a <= 9) ? r.z1 : back
  const [w, d, x, z] = [x1 - x0, z1 - r.z0, (x0 + x1) / 2, (r.z0 + z1) / 2]
  if (kind === 'island') {
    const sit = d > 9.4
    const deep = Math.min(Math.max(d - 5.6 - (sit ? 1.6 : 0), 1.6), 2.4)
    items.push(against({ z0: z1 - 2.9 - deep }, 'front', x, island(m, style, Math.min(Math.max(w - 5.6, 3), 7.5), H, { sit, deep })))
  } else if (kind !== 'peninsula' && w > 8 && d > 8) items.push(breakfast(m, x - (kind === 'l_shape' ? 0.6 : 0), z - 0.6, H))
  return items
}

// A single row of units for homes where the kitchen shares the lounge
export function kitchenette(r, side, from, to, style, m, H, high) {
  const length = Math.min(to - from, 10.5)
  const [cold, long] = length > 6.4 ? [2.86, length - 2.86] : [0, length]
  const at = from + cold + long / 2
  const cook = long > 4.8 ? long / 2 - 1.4 : undefined
  const items = [against(r, side, at, counter(m, style, long, { sink: -long / 2 + 1.1, cook }))]
  if (high) items.push(against(r, side, at, cook === undefined || style.hood === 'hidden' ? wallUnits(m, style.cabinets, -long / 2, long / 2) : wallUnits(m, style.cabinets, -long / 2, cook - 1.3)))
  if (high && cook !== undefined) items.push(against(r, side, at, hood(m, style.hood, cook, H)))
  return cold ? [...items, against(r, side, from + 1.42, fridge(m, 0))] : items
}
