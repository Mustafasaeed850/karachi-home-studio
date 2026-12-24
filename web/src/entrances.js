// The front door and what frames it. Made like the rest of the outside (see facade.js): the wall's face is at z = 0 and
// negative z sticks out towards the street.
import * as THREE from 'three'
import { leaves } from './doors.js'
import { BRACKET, CORNICE, SHADE, STYLES, column, lantern, moulding, pane, plate, pot, tiles, wider } from './facade.js'
import { ball, beam, box, cutout, cylinder, flatShape, foliage, opening, rim, wallShape } from './parts.js'

const CLASSICAL = ['classic', 'neoclassical', 'colonial']
const TIMBER = ['farmhouse', 'tudor', 'tropical']
const OLD = [...CLASSICAL, 'spanish', 'heritage', 'tudor', 'farmhouse'] // these get lanterns

function post(m, style, x, z, high, r) {
  if (CLASSICAL.includes(style) || style === 'spanish') return [column(m.trim, x, 0, z, high, r)]
  if (style === 'heritage') return [column(m.base, x, 0, z, high, r), box(m.base, x - r * 1.7, 0, z - r * 1.7, r * 3.4, 1.4, r * 3.4)]
  if (style === 'art_deco') return [cylinder(m.trim, x, 0, z, r * 1.1, high), ...[0.35, 0.7, 1.05].map((k) => cylinder(m.trim, x, high - k, z, r * 1.3, 0.16))]
  if (style === 'brick') return [box(m.front, x - r * 1.4, 0, z - r * 1.4, r * 2.8, high - 0.3, r * 2.8), box(m.concrete, x - r * 1.6, high - 0.3, z - r * 1.6, r * 3.2, 0.3, r * 3.2)]
  if (TIMBER.includes(style)) {
    return [box(m.rubble, x - r * 1.5, 0, z - r * 1.5, r * 3, 1.5, r * 3), box(m.beams, x - r * 0.75, 1.5, z - r * 0.75, r * 1.5, high - 1.5, r * 1.5)]
  }
  const thin = ['industrial', 'glass'].includes(style)
  return [box(thin ? m.steel : m.trim, x - r * (thin ? 0.5 : 0.8), 0, z - r * (thin ? 0.5 : 0.8), r * (thin ? 1 : 1.6), high, r * (thin ? 1 : 1.6))]
}

// The roof of a porch between x = a and b, reaching `deep` out, with its underside at height y
function lid(m, e, a, b, y, deep) {
  const { style } = e
  const mid = (a + b) / 2
  if (TIMBER.includes(style) && y + (b - a) * 0.3 < e.clear) {
    // A small gable
    const rise = (b - a) * 0.3
    const roof = plate([[a - 0.4, -0.2], [mid, rise + 0.1], [b + 0.4, -0.2], [b + 0.4, 0.1], [mid, rise + 0.42], [a - 0.4, 0.1]])
    return [cutout(m.roof, roof, 0, y + 0.3, -deep - 0.3, deep + 0.3), cutout(style === 'farmhouse' ? m.wall : m.trim, plate([[a, 0], [b, 0], [mid, rise]]), 0, y + 0.3, -deep + 0.1, 0.12), box(m.beams, a - 0.1, y, -deep, b - a + 0.2, 0.36, 0.4),
      ...[a, b - 0.3].map((x) => box(m.beams, x, y, -deep, 0.3, 0.36, deep)), ...[1, -1].map((side) => beam(m.beams, [side > 0 ? a + 0.2 : b - 0.2, y - 1.3, -deep + 0.25], [side > 0 ? a + 1.5 : b - 1.5, y + 0.1, -deep + 0.25], 0.22))]
  }
  if (CLASSICAL.includes(style)) {
    const items = [box(m.trim, a, y, -deep - 0.05, b - a, 0.55, deep + 0.1), box(m.trim, a - 0.1, y + 0.55, -deep - 0.14, b - a + 0.2, 0.14, deep + 0.18)]
    if (y + 2 < e.clear) items.push(cutout(m.trim, plate([[a, 0], [b, 0], [mid, Math.min((b - a) * 0.17, 1.6)]]), 0, y + 0.66, -deep - 0.04, deep + 0.05), rim(m.shade, { start: mid - 0.35, end: mid + 0.35, bottom: y + 0.8, top: y + 1.1 }, 0.02, -deep - 0.06, 0.02))
    return items
  }
  if (style === 'spanish') return [box(m.trim, a, y, -deep, b - a, 0.5, deep), ...tiles(m, a - 0.2, b + 0.2, y + 0.5 + Math.min(deep, 5) * 0.3, Math.min(deep + 0.4, e.out))]
  if (style === 'heritage') {
    const out = Math.min(e.out - deep, 0.9)
    const items = [box(m.base, a, y, -deep, b - a, 1.1, deep)]
    if (out > 0.3) items.push(...[moulding(m.base, a, b, y + 0.5, wider(SHADE, out))].map((part) => { part.position.z += deep; return part }))
    return items
  }
  if (style === 'glass') return [box(m.railGlass, a, y + 0.12, -deep, b - a, 0.07, deep), ...[a, mid - 0.08, b - 0.16].map((x) => box(m.steel, x, y, -deep, 0.16, 0.14, deep)), box(m.steel, a, y, -deep, b - a, 0.14, 0.12)]
  if (style === 'industrial') return [box(m.steel, a, y, -deep, b - a, 0.5, 0.12), box(m.steel, a, y, -deep, 0.12, 0.5, deep), box(m.steel, b - 0.12, y, -deep, 0.12, 0.5, deep), box(m.sheet, a, y + 0.4, -deep, b - a, 0.08, deep), box(m.light, a + 0.4, y + 0.3, -deep / 2, b - a - 0.8, 0.05, 0.08)]
  if (style === 'art_deco' && deep > 1.2) {
    // Rounded at the corners, in three layers
    return [[0, 0.24], [0.24, 0], [0.48, 0.24]].map(([up, by]) => {
      const [p, q, far, r] = [a + by, b - by, -deep + by, Math.min(deep * 0.6, 1.6)]
      const shape = new THREE.Shape().moveTo(p, 0).lineTo(p, far + r).quadraticCurveTo(p, far, p + r, far).lineTo(q - r, far).quadraticCurveTo(q, far, q, far + r).lineTo(q, 0).closePath()
      return flatShape(m.trim, shape, y + up, 0.24)
    }).concat(box(m.light, a + 0.8, y - 0.03, -deep * 0.55, b - a - 1.6, 0.04, 0.12))
  }
  return [box(m.trim, a, y, -deep, b - a, 0.42, deep + 0.05), box(m.slat, a + 0.12, y - 0.05, -deep + 0.12, b - a - 0.24, 0.06, Math.max(deep - 0.12, 0.05)), box(m.light, a + 0.5, y - 0.08, -deep * 0.5, b - a - 1, 0.04, 0.1)]
}

// Each one gets `e`: the opening `h`, its middle, the space around it, the height that is free above the door (`clear`)
// and, when the wall goes on upstairs, how far up it reaches (`rise`).
const ENTRANCES = {
  canopy(m, e) {
    const deep = Math.min(e.out, 4)
    const [a, b, y] = [e.within(e.h.start - 1.7), e.within(e.h.end + 1.7), e.h.top + 0.5]
    const items = lid(m, e, a, b, y, deep)
    if (deep > 1.6 && ['industrial', 'glass', 'contemporary'].includes(e.style)) for (const x of [a + 0.4, b - 0.4]) items.push(beam(m.steel, [x, y + 0.3, -deep + 0.4], [x, Math.min(y + 2.3, e.clear + 1.5), -0.02], 0.07))
    if (OLD.includes(e.style) && !TIMBER.includes(e.style)) for (const x of [a + 0.2, b - 0.5]) items.push(moulding(m.trim, x, x + 0.3, y - 0.95, wider(BRACKET, Math.min(deep, 2) * 0.9)))
    return items
  },
  portico(m, e) {
    const big = e.out > 2.6
    const deep = Math.min(e.out, big ? 5.5 : 0.42)
    const r = big ? 0.4 : 0.28
    const side = big ? 1.7 : e.edge * 0.55
    const [a, b] = [e.within(e.h.start - side - r * 1.45) + r * 1.45, e.within(e.h.end + side + r * 1.45) - r * 1.45]
    const y = Math.min(e.h.top + (big ? 0.7 : 0.35), e.clear - 0.75)
    const items = [a, b].flatMap((x) => post(m, e.style, x, -deep + r * 1.3, y, r))
    if (big) items.push(...[a, b].map((x) => box(CLASSICAL.includes(e.style) ? m.trim : m.beams, x - r * 0.8, 0, -0.14, r * 1.6, y, 0.18)), box(m.stone, a - 0.6, -0.02, -deep, b - a + 1.2, 0.18, deep))
    return [...items, ...lid(m, e, e.within(a - 0.7), e.within(b + 0.7), y, deep)]
  },
  arch(m, e) {
    const big = e.out > 3 && e.clear > e.h.top + 1.2
    const deep = Math.min(e.out, big ? 5 : 0.4)
    const material = { heritage: m.base, tudor: m.rubble, brick: m.front }[e.style] ?? m.trim
    const sharp = e.style === 'heritage'
    const side = big ? 1.8 : e.edge
    const [low, far] = [e.within(e.h.start - side), e.within(e.h.end + side)]
    const w = e.h.end - e.h.start
    const top = Math.min(e.h.top + (big ? 2 : e.h.arch ? 0.9 : 2), e.clear)
    // The hole follows a curved door. Over a straight one it leaves a half circle that is filled with patterned tiles.
    const hole = big ? { start: e.h.start - 0.4, end: e.h.end + 0.4, bottom: 0, top: top - 0.8, arch: sharp ? 2 : w * 0.6, sharp }
      : e.h.arch ? e.h : { ...e.h, top: top - 0.35, arch: top - 0.35 - e.h.top, sharp }
    const face = plate([[low, 0], [far, 0], [far, top], [low, top]])
    face.holes.push(opening(hole))
    const items = [cutout(material, face, 0, 0, -deep, big ? 0.6 : deep + 0.05), rim(material, hole, 0.24, -deep - 0.08, 0.1)]
    if (!big && !e.h.arch && hole.arch > 0.3) items.push(pane(m.azulejo, { ...hole, bottom: e.h.top }, -0.03, 0.03))
    if (big) {
      for (const x of [low, far - 0.5]) {
        const sideHole = { start: 0.8, end: deep - 1, bottom: 0, top: top - 1.6, arch: Math.min(1.2, (deep - 1.8) * 0.4), sharp }
        const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape(0, deep - 0.6, top, deep > 3.2 ? [sideHole] : []), { depth: 0.5, bevelEnabled: false }), material)
        wall.rotation.y = -Math.PI / 2 // runs out from the wall
        wall.position.set(x + 0.5, 0, 0)
        wall.castShadow = wall.receiveShadow = true
        items.push(wall)
      }
      items.push(box(m.trim, low, top, -deep, far - low, 0.3, deep), box(m.stone, low + 0.5, 0, -deep, far - low - 1, 0.16, deep))
    }
    if (sharp) items.push(...[moulding(material, low, far, top, wider(CORNICE, 0.9))].map((part) => { part.position.z += big ? deep : deep * 0.9; return part }))
    if (e.style === 'spanish' && deep > 1) items.push(...tiles(m, low - 0.1, far + 0.1, top + 0.75, 0.9).map((part) => { part.position.z += deep - 0.7; return part }))
    return items
  },
  double_height(m, e) {
    if (!e.rise) return ENTRANCES.portico(m, e)
    const big = e.out > 2.6
    const deep = Math.min(e.out, big ? 6 : 0.5)
    const r = big ? 0.55 : 0.34
    const [a, b] = [e.within(e.h.start - 2.6) + r * 1.45, e.within(e.h.end + 2.6) - r * 1.45]
    const grand = CLASSICAL.includes(e.style)
    const y = e.rise - (grand ? 1.6 : 0.8)
    const places = grand && b - a > 7.5 && big ? [a, a + 1.7, b - 1.7, b] : [a, b]
    const items = [...places.flatMap((x) => post(m, e.style, x, -deep + r * 1.3, y, r)), ...lid(m, { ...e, clear: 99 }, e.within(a - 0.9), e.within(b + 0.9), y, deep)]
    if (big) items.push(...[a, b].map((x) => box(grand ? m.trim : m.front, x - r * 0.8, 0, -0.16, r * 1.6, y, 0.2)), box(m.stone, a - 0.8, -0.02, -deep, b - a + 1.6, 0.18, deep))
    return [...items, ...(grand ? [rim(m.trim, e.h, 0.34, -0.14, 0.2), moulding(m.trim, e.h.start - 0.5, e.h.end + 0.5, e.h.top + 0.36, wider(CORNICE, 0.8))] : [])]
  },
  // A deep box around the door, lined with wood
  frame(m, e) {
    const deep = Math.min(e.out, 2.4)
    const [a, b] = [e.within(e.h.start - 1.8), e.within(e.h.end + 1.2)]
    const top = Math.min(e.h.top + 1.2, e.clear)
    const shell = { brick: m.concrete, industrial: m.steel }[e.style] ?? m.trim
    const items = [box(shell, a, 0, -deep, 0.45, top, deep + 0.05), box(shell, b - 0.45, 0, -deep, 0.45, top, deep + 0.05), box(shell, a, top - 0.45, -deep, b - a, 0.45, deep + 0.05), box(m.light, a + 0.6, top - 0.49, -deep * 0.7, b - a - 1.2, 0.04, 0.1)]
    for (const [from, to] of [[a + 0.45, e.h.start - 0.05], [e.h.end + 0.05, b - 0.45]]) for (let x = from + 0.04; x < to - 0.16; x += 0.32) items.push(box(m.slat, x, 0, -0.16, 0.2, top - 0.45, 0.18))
    items.push(box(m.slat, e.h.start, e.h.top, -0.1, e.h.end - e.h.start, top - 0.45 - e.h.top, 0.12))
    return items
  },
  // Wooden beams with a climbing plant over the path
  pergola(m, e) {
    const deep = e.out > 3 ? Math.min(e.out - 0.4, 8) : e.out
    const [a, b, y] = [e.within(e.h.start - 1.5), e.within(e.h.end + 1.5), Math.min(e.h.top + 0.6, e.clear - 1)]
    const wood = e.style === 'industrial' ? m.steel : m.walnut
    const items = [a, b - 0.35].map((x) => box(wood, x, y, -deep, 0.35, 0.5, deep))
    if (deep > 2.5) items.push(...[a, b - 0.4].map((x) => box(wood, x, 0, -deep + 0.3, 0.4, y, 0.4)))
    for (let z = 0.25; z < deep; z += 0.72) items.push(box(wood, a - 0.3, y + 0.5, -z - 0.1, b - a + 0.6, 0.34, 0.16))
    if (deep > 2.5) {
      for (let i = 0; i < 9; i++) items.push(foliage(i % 3 ? m.leaf : m.flower, a + 0.2 + (i % 4) * 0.4, y + 0.7 + (i % 2) * 0.3, -0.6 - (i * (deep - 1)) / 9, 0.75, 90, 0.19, i + a, 0.6))
      items.push(foliage(m.leaf, a + 0.15, y * 0.55, -deep + 0.4, 0.55, 90, 0.17, a, 3.4))
    }
    return items
  },
  // Broad steps between planters, under a slim roof
  steps(m, e) {
    const deep = Math.min(e.out, 4.4)
    if (deep < 1.6) return ENTRANCES.frame(m, e)
    const round = [...CLASSICAL, 'spanish', 'art_deco', 'heritage'].includes(e.style)
    const w = Math.min(e.h.end - e.h.start + 4, 2 * Math.min(e.mid + e.wall.long / 2, e.wall.long / 2 - e.mid))
    const items = [0, 1, 2].map((i) => {
      const [half, out] = [w / 2 - i * 0.5, deep - i * (deep - 1.5) / 3]
      const shape = new THREE.Shape()
      if (round) shape.moveTo(e.mid - half, 0).bezierCurveTo(e.mid - half, -out * 1.3, e.mid + half, -out * 1.3, e.mid + half, 0).closePath()
      else shape.moveTo(e.mid - half, 0).lineTo(e.mid - half, -out).lineTo(e.mid + half, -out).lineTo(e.mid + half, 0).closePath()
      return flatShape(m.stone, shape, i * 0.26, 0.28)
    })
    const slim = Math.min(deep, 2)
    items.push(...(OLD.includes(e.style) ? [rim(m.trim, e.h, 0.36, -0.16, 0.2), moulding(m.trim, e.h.start - 0.6, e.h.end + 0.6, e.h.top + 0.36, wider(CORNICE, 1.2))] : lid(m, e, e.within(e.h.start - 1), e.within(e.h.end + 1), e.h.top + 0.4, slim)))
    for (const side of [-1, 1]) {
      const x = e.mid + side * (w / 2 + 0.7)
      if (Math.abs(x) + 0.75 > e.wall.long / 2) continue
      items.push(box(m.front, x - 0.7, 0, -deep * 0.8, 1.4, 1.7, deep * 0.8), box(m.trim, x - 0.8, 1.7, -deep * 0.8 - 0.1, 1.6, 0.14, deep * 0.8 + 0.1))
      for (let z = 0.6; z < deep * 0.8; z += 0.9) items.push(foliage(m.leaf, x, 2.3, -z, 0.62, 100, 0.18, x + z), ball(m.lamp, x, 1.96, -deep * 0.8 + 0.25, 0.14))
    }
    return items
  },
}

export function mainDoor(m, spec, h, wall) {
  const { out } = wall
  const style = spec.architecture
  const [w, edge, mid] = [h.end - h.start, Math.min(1.3, h.left, h.right), (h.start + h.end) / 2]
  const high = h.top - (h.arch ?? 0) - 0.18 // of the door itself, below any curve
  const door = new THREE.Group().add(...leaves(m, spec.fittings.main_door, w - 0.42, high))
  door.position.set(mid, 0.02, -0.18)
  const inner = { ...h, start: h.start + 0.18, end: h.end - 0.18, bottom: 0, top: h.top - 0.18 }
  const items = [door, rim(m.windows, inner, 0.18, 0.04, 0.3), box(m.stone, h.start - 0.4, -0.06, -Math.min(out, 1.3), w + 0.8, 0.1, Math.min(out, 1.3) + 0.36)]
  if (h.arch) items.push(pane(['glass', 'french'].includes(spec.fittings.main_door) ? m.frosted : m.door, { ...inner, bottom: high }, 0.13, 0.1)) // the curved top of the door
  const e = { style, h, wall, mid, out, edge, clear: wall.clear, rise: wall.rise, within: (x) => Math.min(Math.max(x, -wall.long / 2), wall.long / 2) }
  const kind = spec.entrance === 'match' ? STYLES[style].entrance : spec.entrance
  items.push(...ENTRANCES[kind](m, e))
  if (edge > 1) {
    if (OLD.includes(style)) items.push(...lantern(m, h.start - edge + 0.35, 5.4), ...lantern(m, h.end + edge - 0.35, 5.4))
    else if (kind !== 'frame') for (const x of [h.start - 0.75, h.end + 0.55]) items.push(box(m.black, x, 5, -0.16, 0.2, 1.1, 0.16), box(m.light, x + 0.04, 5.05, -0.18, 0.12, 1, 0.03))
  }
  if (out > 2 && kind !== 'steps' && Math.min(h.left, h.right) > 1.9) items.push(...pot(m, h.start - 1, -0.95), ...pot(m, h.end + 1, -0.95))
  return items
}
