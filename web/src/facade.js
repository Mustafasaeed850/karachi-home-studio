// Windows, shopfronts and the trim that gives each architecture style its look. The front door is in entrances.js.
// Everything is made for a wall facing the street: x runs from -long/2 to long/2, the wall's face is at z = 0,
// negative z sticks out of the house and positive z goes into it.
import * as THREE from 'three'
import { garageDoor, leaf } from './doors.js'
import { mainDoor } from './entrances.js'
import { ball, beam, box, cutout, cylinder, foliage, opening, pipe, pseudo, railing, rim, tagged, tint, turned, wallShape } from './parts.js'

// window: bars in the glass. edge: what goes around windows. band: trim along the wall. feature: on the widest plain piece.
// top: the edge of a flat roof. rail: balconies. entrance: the usual front door.
export const STYLES = {
  modern: { window: 'plain', edge: 'box', band: 'fascia', feature: 'slats', top: 'rail', rail: 'glass', entrance: 'frame' },
  minimal: { window: 'plain', edge: 'none', band: 'line', feature: 'light', top: 'solid', rail: 'glass', entrance: 'canopy' },
  contemporary: { window: 'plain', edge: 'box', band: 'slabs', feature: 'fins', top: 'rail', rail: 'bars', entrance: 'frame' },
  classic: { window: 'grid', edge: 'classic', band: 'cornice', feature: 'panel', top: 'turned', rail: 'turned', entrance: 'portico' },
  neoclassical: { window: 'grid', edge: 'pediment', band: 'pilasters', feature: 'urn', top: 'turned', rail: 'turned', entrance: 'double_height' },
  colonial: { window: 'shutters', edge: 'colonial', band: 'shade', feature: 'lattice', top: 'solid', rail: 'wood', entrance: 'portico' },
  spanish: { window: 'grid', edge: 'spanish', band: 'tiles', feature: 'plaque', top: 'tiled', rail: 'bars', entrance: 'arch' },
  heritage: { window: 'grid', edge: 'heritage', band: 'heritage', feature: 'niche', top: 'merlons', rail: 'jali', entrance: 'arch' },
  art_deco: { window: 'deco', edge: 'eyebrow', band: 'stripes', feature: 'sunburst', top: 'stepped', rail: 'bars', entrance: 'canopy' },
  brick: { window: 'plain', edge: 'lintel', band: 'beam', feature: 'screen', top: 'screen', rail: 'bars', entrance: 'frame' },
  industrial: { window: 'steel', edge: 'lintel', band: 'steel', feature: 'pipes', top: 'rail', rail: 'cable', entrance: 'canopy' },
  farmhouse: { window: 'grid', edge: 'planks', band: 'battens', feature: 'barn_lamp', top: 'rail', rail: 'wood', entrance: 'portico' },
  tudor: { window: 'diamond', edge: 'timber', band: 'timber', feature: 'ivy', top: 'solid', rail: 'wood', entrance: 'arch' },
  tropical: { window: 'tall', edge: 'sunshade', band: 'eaves', feature: 'green', top: 'planter', rail: 'cable', entrance: 'pergola' },
  glass: { window: 'plain', edge: 'none', band: 'curtain', feature: null, top: 'rail', rail: 'glass', entrance: 'canopy' },
}
export const railKind = (spec) => (spec.railing === 'match' ? STYLES[spec.architecture].rail : spec.railing)
export const railLook = (m, kind) => ({
  glass: { hand: m.windows, post: m.windows }, bars: { hand: m.black, post: m.black }, turned: { hand: m.trim, post: m.trim }, jali: { hand: m.base, post: m.base },
  cable: { hand: m.wood, post: m.black }, wood: { hand: m.beams, post: m.beams }, solid: { hand: m.trim, solid: m.wall },
}[kind])

const points = (list) => list.map(([x, y]) => new THREE.Vector2(x, y))
export const plate = (list) => new THREE.Shape(points(list))

// A moulding along the wall. The profile lists [out, up] points.
export function moulding(material, x0, x1, y, profile) {
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(plate(profile), { depth: x1 - x0, bevelEnabled: false }), material)
  mesh.position.set(x1, y, 0)
  mesh.rotation.y = -Math.PI / 2
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export const wider = (profile, by) => profile.map(([out, up]) => [out * by, up])
export const CORNICE = [[0, 0], [0.12, 0], [0.14, 0.14], [0.27, 0.24], [0.31, 0.42], [0.5, 0.52], [0.5, 0.7], [0, 0.78]]
export const BRACKET = [[0, 0], [0.16, 0.04], [0.3, 0.3], [0.62, 0.55], [0.94, 0.68], [0.94, 0.9], [0, 0.9]]
export const SHADE = [[0, 0.62], [1, 0.16], [1, 0.02], [0, 0.34]]

export const column = (material, x, y, z, high, radius) => turned(material, x, y, z, [
  [radius * 1.45, 0], [radius * 1.45, radius * 0.6], [radius * 1.2, radius * 0.75], [radius * 1.25, radius], [radius, radius * 1.3],
  [radius * 1.02, high * 0.35], [radius * 0.84, high - radius * 1.9], [radius * 1.02, high - radius * 1.7], [radius * 0.95, high - radius * 1.45], [radius * 1.4, high - radius * 0.7], [radius * 1.4, high], [0, high],
])
export const dome = (material, m, x, y, z, r) => [
  turned(material, x, y, z, [[r * 1.12, 0], [r * 1.12, r * 0.12], [r, r * 0.16], [r * 1.06, r * 0.5], [r * 0.98, r * 0.86], [r * 0.7, r * 1.2], [r * 0.32, r * 1.44], [r * 0.08, r * 1.66], [0, r * 1.7]], 1, 36),
  ball(m.brass, x, y + r * 1.76, z, r * 0.11), turned(m.brass, x, y + r * 1.8, z, [[r * 0.05, 0], [0, r * 0.4]]),
]

export const lantern = (m, x, y) => [
  box(m.black, x - 0.06, y + 0.5, -0.5, 0.12, 0.1, 0.5), box(m.black, x - 0.12, y + 0.3, -0.06, 0.24, 0.5, 0.06), turned(m.black, x, y + 0.25, -0.5, [[0.3, 0], [0.04, 0.26], [0, 0.3]], 1, 6),
  cylinder(m.lamp, x, y - 0.35, -0.5, 0.17, 0.6, 0.22), turned(m.black, x, y - 0.45, -0.5, [[0, 0], [0.2, 0.05], [0.2, 0.1]], 1, 6),
]
export const gooseneck = (m, x, y) => [
  pipe(m.black, [[x, y, 0], [x, y + 0.7, -0.2], [x, y + 0.8, -0.9], [x, y + 0.35, -1.15]], 0.05), turned(m.black, x, y - 0.05, -1.15, [[0.55, 0], [0.5, 0.08], [0.16, 0.36], [0.12, 0.5], [0, 0.5]]), ball(m.lamp, x, y + 0.02, -1.15, 0.15),
]
export const pot = (m, x, z, size = 1) => [turned(m.clay, x, 0, z, [[0, 0], [0.42 * size, 0], [0.62 * size, 1.1 * size], [0.7 * size, 1.2 * size], [0.56 * size, 1.2 * size], [0, 1.05 * size]]), foliage(m.leaf, x, 1.9 * size, z, 0.85 * size, 130, 0.2 * size, x * 3 + 1)]
// A flat cloud of leaves on a wall
const creeper = (m, material, x, y, wide, tall, seed) => {
  const bush = foliage(material, x, y, -0.12, 1, 200, 0.17, seed, 1)
  bush.scale.set(wide / 2, tall / 2, 0.24)
  return bush
}

export function pane(material, hole, z, depth) {
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(opening(hole, 0, THREE.Shape), { depth, bevelEnabled: false, curveSegments: 16 }), material)
  mesh.position.z = -(z + depth)
  return mesh
}

// ---- lines on a wall that stop at the openings ----

const pieces = (from, to, blocks) => {
  const found = []
  let start = from
  for (const [a, b] of [...blocks.sort((p, q) => p[0] - q[0]), [to, to]]) {
    if (a - start > 0.3) found.push([start, Math.min(a, to)])
    start = Math.max(start, b)
  }
  return found
}
// Along the wall between heights `low` and `high`
const level = (wall, low, high, by = 0) => pieces(-wall.long / 2, wall.long / 2, wall.holes.filter((h) => h.bottom < high && h.top > low).map((h) => [h.start - by, h.end + by]))
// Up the wall between x and x + wide
const upright = (wall, x, wide, low, high, by = 0) => pieces(low, high, wall.holes.filter((h) => h.start - by < x + wide && h.end + by > x).map((h) => [h.bottom - by, h.top + by]))
// Trim that is `deep` wraps around the corners of the house where there is space.
const span = (wall, deep) => [-wall.long / 2 - Math.min(wall.ends[0], deep), wall.long / 2 + Math.min(wall.ends[1], deep)]

// ---- windows ----

// Frame, glass and glazing bars in the opening
export function glazed(m, kind, h, thick = 0.2) {
  const wood = m.windows
  const i = { ...h, start: h.start + thick, end: h.end - thick, bottom: h.bottom + thick, top: h.top - thick }
  const items = [rim(wood, i, thick, 0.08, 0.22), pane(m.glass, i, 0.17, 0.03)]
  const [w, straight] = [i.end - i.start, i.top - i.bottom - (h.arch ?? 0)]
  const middle = (i.start + i.end) / 2
  const up = (x, wide, tall = i.top - i.bottom) => items.push(box(wood, x - wide / 2, i.bottom, 0.11, wide, tall, 0.15))
  const across = (y, tall) => items.push(box(wood, i.start, y - tall / 2, 0.12, w, tall, 0.13))
  if (kind === 'plain' || kind === 'screen') {
    const parts = Math.max(1, Math.round(w / 2.9))
    for (let k = 1; k < parts; k++) up(i.start + (k * w) / parts, 0.12)
    if (h.arch) across(i.bottom + straight, 0.12)
    return items
  }
  if (kind === 'diamond') {
    // Small lead-lined diamonds
    const step = 0.8
    const high = i.bottom + straight
    for (const way of [1, -1]) {
      for (let c = -(straight + w); c < straight + w; c += step) {
        // Where the line y = way * x + c enters and leaves the glass
        const [p, q] = [0, w].map((x) => way * x + c)
        const [low, top] = [Math.max(Math.min(p, q), 0), Math.min(Math.max(p, q), straight)]
        if (top - low < 0.1) continue
        items.push(beam(m.black, ...[low, top].map((y) => [i.start + (y - c) * way, i.bottom + y, 0.17]), 0.035))
      }
    }
    if (w > 3.4) up(middle, 0.16)
    if (h.arch) across(high, 0.14)
    return items
  }
  if (kind === 'deco') {
    for (const share of [0.27, 0.73]) up(i.start + w * share, 0.1, h.arch ? straight : undefined)
    for (let k = 1; k < 5; k++) for (const x of [i.start, i.start + w * 0.73]) items.push(box(wood, x, i.bottom + (k * straight) / 5, 0.12, w * 0.27, 0.07, 0.13))
    return items
  }
  const [cols, rows, thin] = {
    tall: [Math.max(2, Math.round(w / 1.5)), 1, 0.1], steel: [Math.max(3, Math.round(w / 1.35)), Math.max(3, Math.round(straight / 1.5)), 0.055],
  }[kind] ?? [Math.max(2, 2 * Math.round(w / 3)), Math.max(2, Math.round(straight / 1.5)), 0.07]
  const tall = h.arch ? straight : undefined
  for (let k = 1; k < cols; k++) up(i.start + (k * w) / cols, k * 2 === cols && kind !== 'tall' ? 0.16 : thin, k * 2 === cols && !h.sharp ? undefined : tall)
  for (let k = 1; k < rows + (h.arch ? 1 : 0); k++) across(i.bottom + (k * straight) / rows, k === rows ? 0.16 : thin)
  if (kind === 'tall') across(i.bottom + straight * 0.76, 0.1)
  if (h.arch > 1) {
    // Bars fanning out under the curve
    const [y, reach] = [i.top - h.arch, h.arch * (h.sharp ? 0.8 : 0.97)]
    for (const turn of [0.5, 1, 1.5, 2, 2.5].map((k) => (k * Math.PI) / 3)) {
      const long = Math.cos(turn) ** 2 * (h.sharp ? 0.72 : 0.97) * (w / 2) + Math.sin(turn) ** 2 * reach
      items.push(beam(wood, [middle, y, 0.18], [middle + Math.cos(turn) * long, y + Math.sin(turn) * long * (h.sharp ? 1.05 : 1), 0.18], 0.08, 0.06))
    }
  }
  return items
}

const shutter = (m, x, y, w, h) => {
  const items = [box(m.shutter, x, y, -0.14, w, 0.22, 0.12), box(m.shutter, x, y + h - 0.22, -0.14, w, 0.22, 0.12), box(m.shutter, x, y, -0.14, 0.18, h, 0.12), box(m.shutter, x + w - 0.18, y, -0.14, 0.18, h, 0.12), box(m.shutter, x + 0.1, y, -0.05, w - 0.2, h, 0.03)]
  for (let at = y + 0.3; at < y + h - 0.3; at += 0.26) {
    const slat = box(m.shutter, x + 0.16, at, -0.13, w - 0.32, 0.04, 0.16)
    slat.rotation.x = -0.6
    items.push(slat)
  }
  return items
}
const shutters = (m, h, wall) => {
  const size = Math.min((h.end - h.start) / 4, h.left - 0.6, h.right - 0.6)
  if (size < 0.7 || h.bottom < 1 || wall.out < 0.2) return []
  return [h.start - 0.5 - size, h.end + 0.5].flatMap((x) => shutter(m, x, h.bottom, size, h.top - h.bottom - (h.arch ?? 0)))
}
// Upright wooden slats in front of the glass, in a frame
const slatScreen = (m, h, out) => {
  const [w, tall, z] = [h.end - h.start, h.top - h.bottom, -Math.min(out, 0.5)]
  const items = [0, tall - 0.14].map((y) => box(m.slat, h.start - 0.1, h.bottom + y, z, w + 0.2, 0.14, 0.18))
  const count = Math.round(w / 0.42)
  for (let i = 0; i <= count; i++) items.push(box(m.slat, h.start + (i * (w - 0.16)) / count, h.bottom, z + 0.02, 0.16, tall, 0.14))
  return items
}
// Wrought iron over a window, with a curl in every other gap
function grille(m, h, out) {
  const items = []
  const [w, tall] = [h.end - h.start, h.top - h.bottom - (h.arch ?? 0) * 0.35]
  const count = Math.round(w / 0.55)
  for (let i = 0; i <= count; i++) {
    const x = h.start + (i * w) / count
    items.push(beam(m.black, [x, h.bottom + 0.05, -out], [x, h.bottom + tall, -out], 0.06))
    if (i % 2 && i < count) items.push(pipe(m.black, [0, 1, 2, 3, 4, 5].map((k) => [x + 0.27 + Math.cos(k * 1.047) * 0.2, h.bottom + tall * 0.5 + Math.sin(k * 1.047) * 0.2, -out]), 0.025, true))
  }
  for (const y of [0.05, tall * 0.38, tall * 0.62, tall]) items.push(beam(m.black, [h.start - 0.04, h.bottom + y, -out], [h.end + 0.04, h.bottom + y, -out], 0.07))
  for (const x of [h.start, h.end]) for (const y of [0.05, tall]) items.push(beam(m.black, [x, h.bottom + y, -out], [x, h.bottom + y, 0], 0.07))
  return items
}
const flowerbox = (m, x0, x1, y) => {
  const items = [box(m.black, x0, y, -0.75, x1 - x0, 0.6, 0.7, 0.04)]
  for (let x = x0 + 0.4; x < x1; x += 0.7) items.push(foliage(Math.round(x * 10) % 2 ? m.flower : m.leaf, x, y + 0.75, -0.42, 0.42, 60, 0.13, x))
  return items
}

// What goes around a window or glass door. `by` is 1 where there is space for trim that sticks out half a foot, and less near a boundary.
const EDGES = {
  none: () => [],
  box(m, h, wall, by, w, low) {
    if (wall.seen && !low) return [rim(m.trim, h, 0.22, -Math.min(wall.out, 0.55), Math.min(wall.out, 0.55) + 0.06)]
    return wall.out > 0.6 ? [box(m.trim, h.start - 0.3, h.top + 0.12, -Math.min(wall.out, 1.4), w + 0.6, 0.22, Math.min(wall.out, 1.4) + 0.05)] : []
  },
  classic(m, h, wall, by, w, low, edge) {
    const [x0, x1] = [h.start, h.end]
    const key = plate([[-0.24, 0], [0.24, 0], [0.36, 0.66], [-0.36, 0.66]])
    const items = [rim(m.trim, h, 0.38, -0.14 * by, 0.2), moulding(m.trim, x0 - edge, x1 + edge, h.top + 0.4, wider(CORNICE, by)), cutout(m.trim, key, (x0 + x1) / 2, h.top - 0.14, -0.26 * by, 0.3, 0.03)]
    if (!low) items.push(moulding(m.trim, x0 - edge, x1 + edge, h.bottom - 0.62, wider(CORNICE, 0.8 * by)), ...[x0 - 0.1, x1 - 0.2].map((x) => moulding(m.trim, x, x + 0.3, h.bottom - 1.45, wider(BRACKET, 0.36 * by))))
    return items
  },
  pediment(m, h, wall, by, w, low, edge) {
    const [a, b, mid] = [h.start - edge, h.end + edge, (h.start + h.end) / 2]
    const items = [rim(m.trim, h, 0.34, -0.16 * by, 0.22), box(m.trim, a, h.top + 0.36, -0.2 * by, b - a, 0.34, 0.22), moulding(m.trim, a, b, h.top + 0.62, wider(CORNICE, 0.7 * by))]
    // Pointed and rounded pediments take turns
    if (h.top + 2.2 < wall.height && w > 3) {
      const gable = h.index % 2 ? new THREE.Shape().moveTo(a, 0).quadraticCurveTo(mid, 1.9, b, 0).closePath() : plate([[a, 0], [b, 0], [mid, 1.05]])
      items.push(cutout(m.trim, gable, 0, h.top + 1.36, -0.3 * by, 0.34, 0.04))
    }
    if (!low) items.push(moulding(m.trim, a, b, h.bottom - 0.6, wider(CORNICE, 0.8 * by)), ...[h.start - 0.1, h.end - 0.24].map((x) => box(m.trim, x, h.bottom - 1.3, -0.18 * by, 0.34, 0.72, 0.2, 0.04)))
    return items
  },
  colonial(m, h, wall, by, w, low, edge) {
    const key = plate([[-0.2, 0], [0.2, 0], [0.3, 0.6], [-0.3, 0.6]])
    const items = [rim(m.trim, h, 0.3, -0.1 * by, 0.16), cutout(m.trim, key, (h.start + h.end) / 2, h.top - 0.12, -0.2 * by, 0.26, 0.03)]
    if (!low) items.push(box(m.trim, h.start - edge, h.bottom - 0.32, -0.36 * by, w + 2 * edge, 0.24, 0.42))
    return items
  },
  spanish(m, h, wall, by, w, low) {
    const items = [rim(m.trim, h, 0.34, -0.1 * by, 0.18)]
    if (low) return items
    items.push(box(m.clayRoof, h.start - 0.3, h.bottom - 0.2, -0.34 * by, w + 0.6, 0.16, 0.44))
    if (wall.ground) items.push(...grille(m, h, Math.min(wall.out, 0.42)))
    else if (wall.out > 0.8 && wall.seen) items.push(...flowerbox(m, h.start + 0.2, h.end - 0.2, h.bottom - 0.95))
    return items
  },
  heritage(m, h, wall, by, w, low, edge) {
    const [x0, x1] = [h.start, h.end]
    const items = [rim(m.base, h, 0.42, -0.12 * by, 0.2)]
    if (!low) items.push(box(m.base, x0 - edge, h.bottom - 0.4, -0.4 * by, w + 2 * edge, 0.3, 0.5))
    const reach = Math.min(wall.out, 1.3)
    if (reach > 0.4 && h.top + 1.5 < wall.height) items.push(moulding(m.base, x0 - edge, x1 + edge, h.top + 0.62, wider(SHADE, reach)), ...[x0 - 0.2, (x0 + x1) / 2 - 0.13, x1 - 0.06].map((x) => moulding(m.base, x, x + 0.26, h.top + 0.1, wider(BRACKET, reach * 0.62))))
    return items
  },
  // A slab over the window like an eyebrow, with speed lines below
  eyebrow(m, h, wall, by, w, low, edge) {
    const out = Math.min(wall.out, 1.5)
    const items = [box(m.trim, h.start - edge, h.top + 0.3, -out, w + 2 * edge, 0.36, out + 0.04, out > 0.8 ? 0.16 : 0)]
    if (!low) for (const y of [0.3, 0.62, 0.94]) items.push(box(m.trim, h.start - edge * 0.6, h.bottom - y, -0.16 * by, w + edge * 1.2, 0.13, 0.18, 0.05))
    return items
  },
  lintel(m, h, wall, by, w, low, edge) {
    const items = [box(m.concrete, h.start - edge, h.top, -0.1 * by, w + 2 * edge, 0.75, 0.14)]
    if (!low) items.push(box(m.concrete, h.start - edge * 0.5, h.bottom - 0.3, -0.26 * by, w + edge, 0.3, 0.32))
    return items
  },
  planks(m, h, wall, by, w, low, edge) {
    const side = Math.min(edge, 0.42)
    const items = [h.start - side, h.end].map((x) => box(m.trim, x, h.bottom, -0.12 * by, side, h.top - h.bottom, 0.14))
    items.push(box(m.trim, h.start - side - 0.06, h.top, -0.14 * by, w + 2 * side + 0.12, 0.6, 0.16), box(m.trim, h.start - side - 0.16, h.top + 0.6, -0.3 * by, w + 2 * side + 0.32, 0.14, 0.32))
    if (!low) items.push(box(m.trim, h.start - side - 0.1, h.bottom - 0.3, -0.3 * by, w + 2 * side + 0.2, 0.3, 0.34))
    return items
  },
  timber(m, h, wall, by, w, low, edge) {
    const side = Math.min(edge, 0.4)
    const items = [h.start - side, h.end].map((x) => box(m.beams, x, h.bottom - 0.1, -0.16 * by, side, h.top - h.bottom + 0.2, 0.18))
    items.push(box(m.beams, h.start - side - 0.16, h.top, -0.24 * by, w + 2 * side + 0.32, 0.46, 0.28))
    if (!low) items.push(box(m.beams, h.start - side - 0.16, h.bottom - 0.42, -0.34 * by, w + 2 * side + 0.32, 0.36, 0.38))
    return items
  },
  // A slatted wooden shade on brackets
  sunshade(m, h, wall, by, w, low) {
    const out = Math.min(wall.out, 1.9)
    if (out < 0.5) return [rim(m.slat, h, 0.24, -0.1 * by, 0.16)]
    const items = [rim(m.slat, h, 0.24, -0.12, 0.18), ...[h.start - 0.3, h.end + 0.14].map((x) => box(m.slat, x, h.top + 0.36, -out, 0.16, 0.26, out))]
    for (let z = 0.12; z < out; z += 0.3) items.push(box(m.slat, h.start - 0.4, h.top + 0.62, -z - 0.14, w + 0.8, 0.07, 0.2))
    return items
  },
}

// ---- trim along the whole wall ----

const BANDS = {
  fascia(m, wall, by) {
    const { height, out } = wall
    const [a, b] = span(wall, 0.3 * by)
    const items = [box(m.trim, a, height - 0.75, -0.3 * by, b - a, 0.75, 0.3 * by + 0.02), box(m.windows, a, height - 0.85, -0.05 * by, b - a, 0.1, 0.06)]
    if (wall.front && wall.last && !wall.ground && out > 0.4) {
      // A frame around the whole upper floor
      const [deep, p, q] = [Math.min(out, 1.6), -wall.long / 2, wall.long / 2]
      items.push(box(m.trim, p, 0, -deep, 0.45, height, deep), box(m.trim, q - 0.45, 0, -deep, 0.45, height, deep), box(m.trim, p, height - 0.75, -deep, wall.long, 0.75, deep), box(m.light, p + 0.5, height - 0.79, -deep + 0.35, wall.long - 1, 0.04, 0.1))
    }
    return items
  },
  line(m, wall) {
    const { height, out } = wall
    const items = [box(m.dark, -wall.long / 2, height - 0.42, -0.015, wall.long, 0.07, 0.03)]
    if (wall.last && out > 0.4) {
      const deep = Math.min(out, wall.seen ? 1.3 : 0.5)
      const [a, b] = span(wall, deep)
      items.push(box(m.trim, a, height - 0.3, -deep, b - a, 0.3, deep + 0.02))
    }
    return items
  },
  // Thick floor slabs with wood underneath, and one tall fin
  slabs(m, wall, by) {
    const { height, out } = wall
    if (!wall.front || out < 0.8) return [box(m.trim, -wall.long / 2, height - 0.6, -0.2 * by, wall.long, 0.6, 0.22)]
    const deep = Math.min(out, wall.last ? 1.8 : 1)
    const [a, b] = span(wall, 0.4)
    const items = [box(m.trim, a, height - 0.6, -deep, b - a, 0.6, deep + 0.02), box(m.slat, a + 0.1, height - 0.66, -deep + 0.1, b - a - 0.2, 0.06, deep - 0.1), box(m.light, a + 0.4, height - 0.68, -deep + 0.3, b - a - 0.8, 0.03, 0.08)]
    if (wall.last) items.push(box(m.trim, b - 0.6, 0, -deep, 0.6, height, deep))
    return items
  },
  cornice(m, wall, by) {
    const { height } = wall
    const [a, b] = [-wall.long / 2, wall.long / 2]
    const items = [moulding(m.trim, ...span(wall, 0.5 * by), height - 0.85, wider(CORNICE, by))]
    if (!wall.seen) return items
    for (let x = a + 0.3; x < b - 0.3; x += 0.56) items.push(box(m.trim, x, height - 1.02, -0.24 * by, 0.28, 0.26, 0.25))
    for (const side of [-1, 1]) {
      for (let y = 0, i = 0; y < height - 1.2; y += 0.95, i++) {
        const wide = i % 2 ? 0.85 : 1.3
        const x = side < 0 ? a : b - wide
        if (!wall.holes.some((h) => h.start < x + wide && h.end > x)) items.push(box(m.trim, x, y + 0.04, -0.12 * by, wide, 0.87, 0.14, 0.03))
      }
    }
    if (wall.ground) items.push(...level(wall, 0, 1.1).map(([p, q]) => box(m.trim, p, 0, -0.16 * by, q - p, 1.1, 0.18)))
    return items
  },
  // Flat fluted columns under a deep entablature
  pilasters(m, wall, by) {
    const { height } = wall
    const [a, b] = span(wall, 0.18 * by)
    const items = [box(m.trim, a, height - 1.75, -0.18 * by, b - a, 0.4, 0.2), moulding(m.trim, ...span(wall, 0.6 * by), height - 0.85, wider(CORNICE, 1.2 * by))]
    if (!wall.seen) return items
    for (let x = a + 0.3; x < b - 0.3; x += 0.56) items.push(box(m.trim, x, height - 1.02, -0.26 * by, 0.28, 0.24, 0.28))
    const wide = 1.15
    const places = [-wall.long / 2 + 0.06, wall.long / 2 - wide - 0.06]
    for (const [p, q] of level(wall, 0, height)) if (q - p > 2.6 && q < wall.long / 2 - 0.5 && p > -wall.long / 2 + 0.5) places.push((p + q - wide) / 2)
    for (const x of places) {
      if (wall.holes.some((h) => h.start - 0.4 < x + wide && h.end + 0.4 > x)) continue
      const top = height - 1.75
      items.push(box(m.trim, x - 0.14, 0, -0.34 * by, wide + 0.28, 0.75, 0.36), box(m.trim, x, 0.75, -0.2 * by, wide, top - 1.45, 0.22), box(m.trim, x - 0.1, top - 0.7, -0.28 * by, wide + 0.2, 0.2, 0.3), box(m.trim, x - 0.18, top - 0.24, -0.34 * by, wide + 0.36, 0.24, 0.36))
      for (let k = 0; k < 4; k++) items.push(box(m.trim, x + 0.1 + k * 0.27, 1, -0.28 * by, 0.14, top - 2, 0.1, 0.03))
      for (const side of [0.12, wide - 0.12]) {
        const scroll = cylinder(m.trim, 0, 0, 0, 0.24, 0.36 * by + 0.04)
        scroll.rotation.x = Math.PI / 2
        scroll.position.set(x + side, top - 0.36, 0.18 * by)
        items.push(scroll)
      }
    }
    if (wall.ground) items.push(...level(wall, 0, 1.3).map(([p, q]) => box(m.trim, p, 0, -0.12 * by, q - p, 1.3, 0.14)))
    return items
  },
  // A long sloping shade on wooden brackets, as on bungalows
  shade(m, wall, by) {
    const { height, out } = wall
    const items = [box(m.trim, ...((s) => [s[0], height - 0.5, -0.18 * by, s[1] - s[0]])(span(wall, 0.18 * by)), 0.5, 0.2)]
    if (wall.ground) items.push(...level(wall, 0, 2).map(([p, q]) => box(m.trim, p, 0, -0.14 * by, q - p, 2, 0.16)))
    if (!wall.seen || out < 1.2) return items
    const deep = Math.min(out, 2.4)
    for (const [p, q] of pieces(...span(wall, deep), wall.porch ? [wall.porch] : [])) {
      if (q - p < 1) continue
      items.push(...tiles(m, p, q, height - 0.55, deep))
      const count = Math.max(1, Math.round((q - p) / 4.5))
      for (let i = 0; i <= count; i++) {
        const x = p + 0.1 + (i * (q - p - 0.45)) / count
        items.push(moulding(m.shutter, x, x + 0.25, height - 2.55, wider(BRACKET, deep * 0.72)))
      }
    }
    return items
  },
  tiles(m, wall, by) {
    const { height, out } = wall
    if (!wall.last) return [box(m.trim, ...((s) => [s[0], height - 0.35, -0.14 * by, s[1] - s[0]])(span(wall, 0.14 * by)), 0.3, 0.16)]
    if (out < 0.35) return []
    const deep = Math.min(out, 1.6)
    const [a, b] = span(wall, deep)
    const items = tiles(m, a, b, height + 0.15, deep)
    if (wall.seen) for (let x = a + 0.8; x < b - 0.6; x += 2.6) items.push(box(m.walnut, x, height - 1.25, -deep * 0.55, 0.34, 0.4, deep * 0.55))
    return items
  },
  heritage(m, wall, by) {
    const { height, out } = wall
    const [a, b] = span(wall, 0.22 * by)
    const items = [box(m.base, a, height - 0.45, -0.22 * by, b - a, 0.45, 0.24)]
    if (!wall.seen) return items
    if (wall.ground) items.push(...level(wall, 0, 2.9).flatMap(([p, q]) => [box(m.base, p, 0, -0.18 * by, q - p, 2.7, 0.2), box(m.base, p, 2.7, -0.28 * by, q - p, 0.2, 0.3)]))
    for (let x = a + 0.35; x < b - 0.2; x += 0.7) items.push(box(m.base, x, height - 0.75, -0.16 * by, 0.35, 0.3, 0.18))
    if (wall.last && out > 0.45) {
      const deep = Math.min(out, 2)
      const [p, q] = span(wall, deep)
      items.push(moulding(m.base, p, q, height - 0.35, wider(SHADE, deep)))
      const count = Math.max(2, Math.round(wall.long / 3.4))
      for (let i = 0; i <= count; i++) {
        const x = -wall.long / 2 + 0.05 + (i * (wall.long - 0.4)) / count
        items.push(moulding(m.base, x, x + 0.3, height - 0.98, wider(BRACKET, deep * 0.72)))
      }
    }
    return items
  },
  // Speed lines and ribbed corners
  stripes(m, wall, by) {
    const { height } = wall
    const [a, b] = span(wall, 0.22 * by)
    const items = [0.3, 0.72, 1.14].map((y) => box(m.trim, a, height - y - 0.2, -0.22 * by, b - a, 0.2, 0.24, 0.07))
    if (!wall.seen) return items
    if (wall.ground) items.push(...level(wall, 0, 1.2).map(([p, q]) => box(m.base, p, 0, -0.1 * by, q - p, 1.2, 0.12)))
    for (const x of [0.12, 0.5, 0.88].flatMap((k) => [-wall.long / 2 + k, wall.long / 2 - k - 0.2])) for (const [y, top] of upright(wall, x, 0.2, 0, height - 1.4, 0.3)) items.push(box(m.trim, x, y, -0.2 * by, 0.2, top - y, 0.22, 0.05))
    return items
  },
  // A concrete ring beam over a row of standing bricks
  beam(m, wall, by) {
    const { height } = wall
    const [a, b] = span(wall, 0.12 * by)
    const items = [box(m.concrete, a, height - 0.8, -0.12 * by, b - a, 0.8, 0.14)]
    if (wall.seen) for (let x = -wall.long / 2 + 0.03; x < wall.long / 2 - 0.3; x += 0.36) items.push(box(m.front, x, height - 1.55, -0.07 * by, 0.31, 0.72, 0.09))
    return items
  },
  // Steel beams and columns left in view
  steel(m, wall, by) {
    const { height } = wall
    const [deep, a, b] = [0.5 * by, ...span(wall, 0.1)]
    const items = [box(m.steel, a, height - 0.14, -deep, b - a, 0.14, deep), box(m.steel, a, height - 1, -deep, b - a, 0.14, deep), box(m.steel, a, height - 0.95, -deep * 0.55, b - a, 0.9, 0.08)]
    if (!wall.seen) return items
    for (const x of [-wall.long / 2, wall.long / 2 - 0.6]) for (const [y, top] of upright(wall, x, 0.6, 0, height - 1)) items.push(box(m.steel, x, y, -deep, 0.6, top - y, 0.1), box(m.steel, x + 0.24, y, -deep, 0.1, top - y, deep))
    for (let x = a + 1.5; x < b - 1; x += 4) for (const y of [0.4, 0.66]) items.push(ball(m.steel, x, height - y, -deep * 0.55 - 0.03, 0.06))
    return items
  },
  // Board and batten walls over a stone base
  battens(m, wall, by) {
    const { height, long } = wall
    const items = [box(m.trim, ...((s) => [s[0], height - 0.55, -0.16 * by, s[1] - s[0]])(span(wall, 0.16 * by)), 0.55, 0.18)]
    if (!wall.seen) return items
    const base = wall.ground ? 1.7 : 0
    if (base) items.push(...level(wall, 0, base).flatMap(([p, q]) => [box(m.rubble, p, 0, -0.2 * by, q - p, base, 0.22), box(m.trim, p, base, -0.28 * by, q - p, 0.14, 0.3)]))
    for (const x of [-long / 2, long / 2 - 0.42]) for (const [y, top] of upright(wall, x, 0.42, base, height - 0.5, 0.3)) items.push(box(m.trim, x, y, -0.16 * by, 0.42, top - y, 0.18))
    const count = Math.round(long / 1.15)
    for (let i = 1; i < count; i++) {
      const x = -long / 2 + (i * long) / count - 0.08
      for (const [y, top] of upright(wall, x, 0.16, base, height - 0.5, 0.5)) items.push(box(m.wall, x, y, -0.09 * by, 0.16, top - y, 0.1))
    }
    return items
  },
  // Dark timbers over plaster upstairs, over a stone base downstairs
  timber(m, wall, by) {
    const { height, long } = wall
    const z = -0.14 * by
    const [a, b] = span(wall, 0.2 * by)
    const items = [box(m.beams, a, height - 0.5, -0.2 * by, b - a, 0.5, 0.22)]
    if (!wall.seen) return items
    if (wall.ground) items.push(...level(wall, 0, 2.5).flatMap(([p, q]) => [box(m.rubble, p, 0, -0.18 * by, q - p, 2.4, 0.2), box(m.beams, p, 2.4, -0.2 * by, q - p, 0.3, 0.22)]))
    else items.push(box(m.beams, a, 0, -0.2 * by, b - a, 0.42, 0.22), ...level(wall, 3.2, 3.5, 0.3).map(([p, q]) => box(m.beams, p, 3.2, z, q - p, 0.3, 0.16)))
    const low = wall.ground ? 2.7 : 0.4
    const count = Math.max(2, Math.round(long / 2.7))
    const posts = Array.from({ length: count + 1 }, (_, i) => -long / 2 + (i * (long - 0.4)) / count)
    for (const x of posts) for (const [y, top] of upright(wall, x, 0.4, low, height - 0.5, 0.4)) items.push(box(m.beams, x, y, z, 0.4, top - y, 0.16))
    posts.slice(0, -1).forEach((x, i) => {
      const next = posts[i + 1]
      if (wall.holes.some((h) => h.start - 0.5 < next && h.end + 0.5 > x + 0.4)) return
      const [p, q, y0, y1] = [x + 0.4, next, wall.ground ? 2.8 : 3.5, height - 0.6]
      items.push(beam(m.beams, i % 2 ? [p, y0, z + 0.06] : [q, y0, z + 0.06], i % 2 ? [q, y1, z + 0.06] : [p, y1, z + 0.06], 0.32, 0.12))
    })
    return items
  },
  // A deep roof edge lined with wood
  eaves(m, wall, by) {
    const { height, out } = wall
    if (!wall.last || out < 0.6) return [box(m.slat, ...((s) => [s[0], height - 0.5, -0.15 * by, s[1] - s[0]])(span(wall, 0.15 * by)), 0.5, 0.17)]
    const deep = Math.min(out, 2.6)
    const [a, b] = span(wall, deep)
    const items = [box(m.trim, a, height - 0.42, -deep, b - a, 0.42, deep + 0.02), box(m.slat, a, height - 0.5, -deep - 0.02, b - a, 0.5, 0.08)]
    for (let z = 0.2; z < deep - 0.1; z += 0.34) items.push(box(m.slat, a + 0.05, height - 0.5, -z - 0.2, b - a - 0.1, 0.08, 0.24))
    return items
  },
  // Sheets of glass from floor to floor, held by thin metal bars
  curtain(m, wall, by) {
    const { height, long } = wall
    const [a, b] = [-long / 2, long / 2]
    if (!wall.seen) return [box(m.windows, a, height - 0.4, -0.12 * by, long, 0.4, 0.14)]
    const skin = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape(a, b, height, wall.holes), { depth: 0.06, bevelEnabled: false }), m.spandrel)
    skin.position.z = 0.02
    skin.receiveShadow = true
    const items = [skin, box(m.windows, a, height - 0.24, -0.3 * by, long, 0.24, 0.32)]
    const solid = { ...wall, holes: wall.holes.filter((h) => h.kind !== 'window' && h.kind !== 'glass_door') }
    const count = Math.max(2, Math.round(long / 3.3))
    for (let i = 0; i <= count; i++) {
      const x = a + (i * (long - 0.14)) / count
      for (const [y, top] of upright(solid, x, 0.14, 0, height)) items.push(box(m.windows, x, y, -0.34 * by, 0.14, top - y, 0.36))
    }
    for (const y of [1.36, 7.5]) items.push(...level(solid, y, y + 0.12).map(([p, q]) => box(m.windows, p, y, -0.16 * by, q - p, 0.12, 0.18)))
    return items
  },
}

// ---- something special on the widest plain piece of a front wall ----

const FEATURES = {
  slats(m, x, wide, high, by) {
    const items = [box(m.dark, x, 0.25, -0.05, wide, high - 1.3, 0.06)]
    for (let at = x; at < x + wide - 0.1; at += 0.36) items.push(box(m.slat, at, 0.25, -0.05 - 0.2 * by, 0.2, high - 1.3, 0.2 * by + 0.02))
    return items
  },
  light: (m, x, wide, high) => [box(m.trim, x + wide / 2 - 0.5, 1, -0.06, 1, high - 3, 0.08), box(m.light, x + wide / 2 - 0.12, 1.3, -0.09, 0.24, high - 3.6, 0.05)],
  fins(m, x, wide, high, by) {
    const items = [box(m.rubble, x, 0, -0.1 * by, wide, high - 0.6, 0.12)]
    const count = Math.max(2, Math.round(wide / 1.5))
    for (let i = 0; i < count; i++) items.push(box(m.trim, x + 0.15 + (i * (wide - 0.5)) / (count - 1), 0, -0.9 * by, 0.2, high - 0.6, 0.9 * by))
    return items
  },
  panel: (m, x, wide, high, by) => [[0.2, 0.18], [0.62, 0.1]].map(([edge, thick]) => rim(m.trim, { start: x + edge + thick, end: x + wide - edge - thick, bottom: 1.6 + edge, top: high - 1.8 - edge }, thick, -0.1 * by, 0.12)),
  // An arched niche with an urn
  urn(m, x, wide, high, by) {
    const [mid, half] = [x + wide / 2, Math.min(wide / 2 - 0.5, 1.3)]
    if (half < 0.6) return []
    const niche = { start: mid - half, end: mid + half, bottom: 2.4, top: 7.6, arch: half }
    return [rim(m.trim, niche, 0.24, -0.14 * by, 0.16), pane(m.shade, niche, -0.012, 0.01), moulding(m.trim, mid - half - 0.3, mid + half + 0.3, 1.8, wider(CORNICE, by)),
      ...(by > 0.8 ? [turned(m.trim, mid, 2.56, -0.3, [[0.24, 0], [0.24, 0.12], [0.08, 0.3], [0.1, 0.42], [0.42, 0.9], [0.46, 1.3], [0.3, 1.5], [0.4, 1.62], [0, 1.6]], 0.6)] : [])]
  },
  // A lattice with bougainvillea
  lattice(m, x, wide, high) {
    const items = []
    const [w, tall] = [Math.min(wide, 4), 6]
    const start = x + (wide - w) / 2
    for (let c = -tall; c < w; c += 0.7) for (const way of [1, -1]) {
      const ends = [0, tall].map((y) => (way > 0 ? c + y : w - c - y))
      const at = (y) => (way > 0 ? c + y : w - c - y)
      const inside = [0, tall].map((y, i) => Math.min(Math.max(ends[i], 0), w)).map((v) => (way > 0 ? v - c : w - c - v))
      items.push(beam(m.shutter, [start + at(inside[0]), 1 + inside[0], -0.05], [start + at(inside[1]), 1 + inside[1], -0.05], 0.09, 0.05))
    }
    return [...items, creeper(m, m.flower, start + w * 0.35, 5.4, w * 0.9, 3.4, x), creeper(m, m.leaf, start + w * 0.6, 3.4, w * 0.7, 4, x + 3)]
  },
  // A panel of painted tiles in an iron frame
  plaque(m, x, wide, high, by) {
    const w = Math.min(wide - 0.5, 3)
    const start = x + (wide - w) / 2
    return [box(m.azulejo, start, 3, -0.05 * by, w, 3.4, 0.07), rim(m.black, { start, end: start + w, bottom: 3, top: 6.4 }, 0.12, -0.1 * by, 0.12), ...(by > 0.8 ? lantern(m, start + w / 2, 7.6) : [])]
  },
  niche(m, x, wide, high, by) {
    const [mid, half] = [x + wide / 2, Math.min(wide / 2 - 0.4, 1.9)]
    const niche = { start: mid - half, end: mid + half, bottom: 3.1, top: 7.7, arch: Math.min(half * 0.9, 1.6), sharp: true }
    return [rim(m.base, niche, 0.3, -0.14 * by, 0.16), pane(m.shade, niche, -0.012, 0.01), pane(m.jali, niche, -0.05, 0.03)]
  },
  sunburst(m, x, wide, high, by) {
    const [mid, r, y] = [x + wide / 2, Math.min(wide / 2 - 0.3, 2.1), 5]
    const items = [box(m.trim, mid - r - 0.1, y - 0.24, -0.16 * by, 2 * r + 0.2, 0.24, 0.18, 0.05)]
    for (let i = 0; i <= 8; i++) {
      const turn = (i * Math.PI) / 8
      items.push(beam(m.trim, [mid + Math.cos(turn) * 0.4, y + Math.sin(turn) * 0.4, -0.05 * by], [mid + Math.cos(turn) * r, y + Math.sin(turn) * r, -0.05 * by], 0.14, 0.12))
    }
    const sun = cylinder(m.trim, 0, 0, 0, 0.5, 0.18 * by + 0.02)
    sun.rotation.x = Math.PI / 2
    sun.position.set(mid, y, 0.09 * by)
    for (const k of [-1, 0, 1]) items.push(box(m.trim, mid + k * 0.5 - 0.1, 0.6, -0.14 * by, 0.2, y - 1.1, 0.16, 0.04))
    return [...items, sun]
  },
  // Bricks with gaps between them
  screen(m, x, wide, high, by) {
    const w = Math.min(wide - 0.3, 6)
    const start = x + (wide - w) / 2
    const items = [box(m.shade, start, 1.2, -0.02, w, high - 3.4, 0.03), rim(m.concrete, { start, end: start + w, bottom: 1.2, top: high - 2.2 }, 0.2, -0.22 * by, 0.24)]
    for (let row = 0; row * 0.36 < high - 3.6; row++) for (let at = (row % 2) * 0.52; at < w - 0.2; at += 1.04) items.push(box(m.front, start + at, 1.22 + row * 0.36, -0.2 * by, Math.min(0.72, w - at), 0.3, 0.2 * by))
    return items
  },
  pipes: (m, x, wide, high, by) => [...[0.5, 0.95].flatMap((k) => [cylinder(m.steel, x + k, 0, -0.16 * by, 0.11, high), ...[1.5, 5, 8.5].map((y) => box(m.steel, x + k - 0.16, y, -0.2 * by, 0.32, 0.12, 0.2))]), ...(by > 0.9 && wide > 2.4 ? gooseneck(m, x + wide * 0.62, 7.4) : [])],
  barn_lamp: (m, x, wide, high, by) => (by > 0.9 ? gooseneck(m, x + wide / 2, 7.2) : []),
  ivy: (m, x, wide, high, by) => [creeper(m, m.leaf, x + wide * 0.45, 4.2, wide * 0.9, 7.6, x), creeper(m, m.leaf, x + wide * 0.62, 6.8, wide * 0.5, 3.6, x + 7), ...(by > 0.8 && wide > 2.4 ? lantern(m, x + wide - 0.5, 5.8) : [])],
  green(m, x, wide, high) {
    const w = Math.min(wide - 0.2, 6)
    const start = x + (wide - w) / 2
    const items = [box(m.slat, start, 0.4, -0.06, w, high - 2, 0.08), box(m.walnut, start - 0.1, 0, -0.5, w + 0.2, 0.9, 0.5)]
    for (let i = 0; i < w * 2.4; i++) items.push(creeper(m, i % 7 === 3 ? m.flower : m.leaf, start + 0.5 + pseudo(i + x) * (w - 1), 1.4 + pseudo(i * 3 + x) * (high - 4), 1.7, 1.5, i + x))
    return items
  },
}

// A sloping edge of round clay tiles, `out` deep, with its top at height y
export function tiles(m, x0, x1, y, out) {
  const drop = out * 0.42
  const items = [moulding(m.walnut, x0, x1, y - drop, [[0, drop - 0.12], [out - 0.06, -0.12], [out - 0.06, -0.2], [0, drop - 0.24]]), moulding(m.clayRoof, x0, x1, y - drop, [[0, drop], [out, 0], [out, -0.1], [0, drop - 0.12]])]
  const count = Math.max(1, Math.round((x1 - x0) / 0.62))
  for (let i = 0; i < count; i++) {
    // Half a pipe, a little wider at its lower end
    const tile = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, Math.hypot(out, drop) + 0.06, 9, 1, true, 0, Math.PI).rotateY(-Math.PI / 2).rotateX(-Math.PI / 2), m.clayRoof)
    tile.position.set(x0 + ((i + 0.5) * (x1 - x0)) / count, y - drop / 2 + 0.02, out / 2)
    tile.rotation.x = Math.atan(0.42)
    tile.castShadow = tile.receiveShadow = true
    items.push(tile)
  }
  return items
}

const SIGNS = ['#0b6468', '#9a3b2c', '#27474e', '#c58a2a', '#4d5b36', '#5b3a57']
const AWNED = ['classic', 'neoclassical', 'colonial', 'spanish', 'heritage', 'farmhouse', 'tudor'] // the others get a flat glass shade
function shopfront(m, style, h, wall, number) {
  const w = h.end - h.start
  const mid = (h.start + h.end) / 2
  const glass = { ...h, start: h.start + 0.14, end: h.end - 0.14, bottom: 0.1, top: h.top - 0.14 }
  const items = [rim(m.windows, glass, 0.14, 0.06, 0.24), pane(m.glass, glass, 0.16, 0.04)]
  // Double glass doors in the middle
  for (const x of [mid - 2.6, mid - 0.06, mid + 2.48]) if (w > 7 || x === mid - 0.06) items.push(box(m.windows, x, 0, 0.1, 0.12, h.top, 0.16))
  if (h.top > 7.6) items.push(box(m.windows, h.start, 7.2, 0.1, w, 0.12, 0.16))
  for (const x of [mid - 0.36, mid + 0.28]) items.push(beam(m.metal, [x, 2.4, -0.1], [x, 4.6, -0.1], 0.08))
  const colour = SIGNS[number % SIGNS.length]
  const out = Math.min(wall.out, 0.5)
  const [a, b] = [h.start - Math.min(h.left, 0.3), h.end + Math.min(h.right, 0.3)]
  items.push(tint(box(m.painted, a, h.top + 0.15, -out, b - a, 1.45, out), colour), box(m.light, a + 0.15, h.top + 0.1, -out + 0.08, b - a - 0.3, 0.05, 0.08), box(m.light, a + 0.2, h.top + 1.5, -out - 0.02, b - a - 0.4, 0.04, 0.04), box(m.white, a + (b - a) * 0.24, h.top + 0.72, -out - 0.03, (b - a) * 0.52, 0.32, 0.03, 0.01))
  if (wall.out < 2) return items
  const reach = Math.min(wall.out, 3.4)
  if (!AWNED.includes(style)) {
    items.push(box(m.railGlass, a, h.top - 0.02, -reach, b - a, 0.06, reach), ...[a + 0.3, b - 0.4].flatMap((x) => [box(m.steel, x, h.top - 0.14, -reach, 0.1, 0.12, reach), beam(m.steel, [x + 0.05, h.top + 0.04, -reach + 0.4], [x + 0.05, h.top + 1.5, -0.4], 0.05)]))
    return items
  }
  const stripes = Math.round((b - a) / 0.8) // a striped awning
  for (let i = 0; i < stripes; i++) {
    const [x, each] = [a + (i * (b - a)) / stripes, (b - a) / stripes]
    items.push(tint(moulding(m.cloth, x, x + each, h.top - 0.05, [[0.02, 0], [reach, -1.1], [reach, -1.55], [reach - 0.03, -1.55], [reach - 0.03, -1.12], [0.02, -0.04]]), i % 2 ? '#f6f1e6' : colour))
  }
  return items
}

const condenser = (m, x, y) => {
  const ring = cylinder(m.dark, 0, 0, 0, 0.72, 0.05)
  ring.rotation.x = Math.PI / 2
  ring.position.set(x - 0.3, y + 0.95, 0.98)
  return [box(m.white, x - 1.35, y, -0.95, 2.7, 1.9, 0.85, 0.06), ring, box(m.black, x - 1.1, y - 0.14, -1, 0.12, 0.14, 1), box(m.black, x + 0.98, y - 0.14, -1, 0.12, 0.14, 1), pipe(m.white, [[x + 1.35, y + 0.4, -0.5], [x + 1.7, y + 0.6, -0.12], [x + 1.75, y + 2.6, -0.08]], 0.07)]
}

// Everything on the outside of one wall
export function facade(m, spec, wall) {
  const style = STYLES[spec.architecture]
  const by = Math.min(wall.out, 0.5) / 0.5
  const trim = BANDS[style.band](m, wall, by)
  if (style.feature && wall.front) {
    const [from, to] = level(wall, 0.3, wall.height - 1).filter(([a, b]) => !wall.porch || b <= wall.porch[0] + 0.1 || a >= wall.porch[1] - 0.1).sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? [0, 0]
    const wide = Math.min(to - from - 0.6, 7)
    if (wide > 1.4) trim.push(...FEATURES[style.feature](m, (from + to - wide) / 2, wide, wall.height, by))
  }
  const [windows, doors] = [[], []]
  const kind = spec.window_style === 'match' ? style.window : spec.window_style
  const edging = m[{ heritage: 'base' }[spec.architecture] ?? 'trim']
  wall.holes.forEach((h, index) => {
    const mid = (h.start + h.end) / 2
    const w = h.end - h.start
    if (h.kind === 'window' || h.kind === 'glass_door') {
      const low = h.bottom < 0.4
      windows.push(...glazed(m, kind === 'shutters' ? 'grid' : kind, h), ...EDGES[style.edge](m, { ...h, index }, wall, by, w, low, Math.min(0.5, h.left, h.right)))
      if (kind === 'shutters') windows.push(...shutters(m, h, wall))
      if (kind === 'screen' && !low && wall.out > 0.2) windows.push(...slatScreen(m, h, wall.out))
      if (low) windows.push(beam(m.metal, [mid - 0.25, 2.8, 0], [mid - 0.25, 4.2, 0], 0.07))
      else if (!wall.seen && wall.out > 1.6 && h.width > 3 && h.left > 3.4) windows.push(...condenser(m, h.start - 2, Math.max(h.bottom - 0.6, 0.6)))
    } else if (h.kind === 'door') doors.push(tagged('entrance', mainDoor(m, spec, h, wall)))
    else if (h.kind === 'shopfront') doors.push(...shopfront(m, spec.architecture, h, wall, Math.round(mid + 40)))
    else if (h.kind === 'garage_door') {
      const door = new THREE.Group().add(...garageDoor(m, spec.garage_door, w, h.top))
      door.position.set(mid, 0, -0.22)
      doors.push(tagged('garage_door', [door, rim(edging, h, 0.35, -Math.min(wall.out, 0.2), 0.4), box(m.light, h.start + 0.3, h.top - 0.03, 0.06, w - 0.6, 0.03, 0.08)]))
    } else if (h.kind === 'gate') doors.push(tagged('garage_door', [rim(edging, h, 0.35, -Math.min(wall.out, 0.2), 0.6)]))
    else {
      // The kitchen's back door, with a small roof over it
      const door = new THREE.Group().add(...leaf(m, spec.fittings.inner_door, w - 0.36, h.top - 0.2))
      door.position.set(mid, 0.02, -0.18)
      doors.push(door, rim(m.wood, { ...h, start: h.start + 0.16, end: h.end - 0.16, bottom: 0, top: h.top - 0.16 }, 0.16, 0.04, 0.3))
      if (wall.out > 1.2) doors.push(moulding(m.trim, h.start - 0.4, h.end + 0.4, h.top + 0.3, wider(SHADE, Math.min(wall.out, 2))))
    }
  })
  return [tagged('walls', trim), tagged('windows', windows), ...doors]
}

// ---- the low wall or railing at the edge of a flat roof ----

const raised = (items, y) => items.map((part) => { part.position.y += y; return part })

// `seen` faces the street.
export function parapet(m, spec, long, seen) {
  const [a, thick] = [-long / 2, 0.5]
  const solid = (high) => [box(seen ? m.front : m.wall, a, 0, 0, long, high, thick), box(m.trim, a, high, -0.08, long, 0.16, thick + 0.16)]
  if (!seen) return solid(3)
  const style = STYLES[spec.architecture]
  const top = spec.railing === 'match' ? style.top : spec.railing === 'solid' ? 'solid' : spec.railing === 'turned' ? 'turned' : 'rail'
  const kind = railKind(spec)
  if (long < 1.2) return solid(3)
  const line = [[a + 0.1, 0, 0.25], [-a - 0.1, 0, 0.25]]
  if (top === 'rail') return [...solid(0.9), ...raised(railing(m, kind, ...line, { high: 2.2, ...railLook(m, kind) }), 1)]
  if (top === 'turned') {
    const items = [...solid(0.6), ...raised(railing(m, 'turned', ...line, { high: 2.1, hand: m.trim, post: m.trim }), 0.7)]
    const posts = Math.max(1, Math.round(long / 9))
    for (let i = 0; i <= posts; i++) {
      const x = a + 0.35 + (i * (long - 0.7)) / posts
      items.push(box(m.trim, x - 0.38, 0, -0.13, 0.76, 3, 0.76), box(m.trim, x - 0.48, 3, -0.23, 0.96, 0.18, 0.96), ball(m.trim, x, 3.5, 0.25, 0.34))
    }
    return items
  }
  if (top === 'merlons') {
    const items = solid(2)
    const count = Math.max(1, Math.round(long / 1.15))
    const each = long / count
    const merlon = new THREE.Shape()
    merlon.moveTo(-each * 0.42, 0).lineTo(each * 0.42, 0).lineTo(each * 0.42, 0.5).quadraticCurveTo(each * 0.38, 0.95, 0, 1.25).quadraticCurveTo(-each * 0.38, 0.95, -each * 0.42, 0.5).closePath()
    for (let i = 0; i < count; i++) items.push(cutout(m.base, merlon, a + (i + 0.5) * each, 2.16, 0.1, 0.3))
    return [...items, box(m.base, a, 0.95, -0.06, long, 0.14, 0.1)]
  }
  if (top === 'tiled') return [...solid(2.6), ...tiles(m, a, -a, 3.1, 0.7).map((part) => { part.position.z -= 0.62; return part })]
  if (top === 'stepped') {
    // Rises in steps to the middle, with ribs
    const items = solid(2.3)
    for (const [share, high] of [[0.52, 3.2], [0.26, 4.1]]) items.push(box(m.front, -long * share / 2, 0, -0.06, long * share, high, thick), box(m.trim, -long * share / 2, high, -0.14, long * share, 0.16, thick + 0.16))
    for (const k of [-1, 0, 1]) items.push(box(m.trim, k * Math.min(long * 0.07, 0.8) - 0.13, 0.3, -0.18, 0.26, 4.4, 0.16, 0.05))
    return items
  }
  if (top === 'screen') {
    const items = [...solid(1), box(m.trim, a, 3, -0.08, long, 0.16, thick + 0.16)]
    for (let row = 0; row < 5; row++) for (let x = a + (row % 2) * 0.52; x < -a - 0.2; x += 1.04) items.push(box(m.front, x, 1.16 + row * 0.37, 0.08, Math.min(0.74, -a - x), 0.37, 0.34))
    return items
  }
  if (top === 'planter') {
    const items = [...solid(2), box(m.walnut, a + 0.05, 2.16, 0, long - 0.1, 0.5, 0.5)]
    for (let x = a + 0.7; x < -a - 0.4; x += 1.25) items.push(foliage(Math.round(x * 7) % 4 ? m.leaf : m.flower, x, 2.9, 0.2, 0.62, 90, 0.17, x))
    return items
  }
  return solid(3)
}
