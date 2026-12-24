// Stairs of every shape and material. They are made for a house with the stairs on the left; inside.js mirrors the others.
// The first step is at the front beside the outer wall, and the last one ends at the front beside the lounge.
import * as THREE from 'three'
import { LINING, beam, cylinder, flatShape, railing } from './parts.js'

const RISERS = 18
const SPIRAL = 2.68 // radius

// The opening in the floor above. A spiral needs less of it.
export function stairHole(s, kind) {
  const [x0, x1] = s.side === 'right' ? [s.x, s.x + s.width - LINING] : [s.x + LINING, s.x + s.width]
  const z1 = s.z + s.depth - LINING
  return { x0, x1, z0: kind === 'spiral' ? z1 - 2 * SPIRAL - 0.3 : s.z + LINING, z1 }
}

// Every step has an inner and an outer edge, each a path from where you step on to where you leave.
// `u` runs from the outer wall towards the lounge and `v` from the front to the rear.
function steps(kind, W, D) {
  const middle = W / 2
  const straight = (n, from, to, up, half = 0) => Array.from({ length: n }, (_, i) => {
    const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / n)
    return up ? { inner: [[middle - half, a], [middle - half, b]], outer: [[0, a], [0, b]] } : { inner: [[middle + half, a], [middle + half, b]], outer: [[W, a], [W, b]] }
  })
  if (kind === 'u_turn') {
    const turn = 8 * 0.82
    return [...straight(8, 0, turn, true), { inner: [[middle, turn]], outer: [[0, turn], [0, D], [W, D], [W, turn]], landing: true }, ...straight(8, turn, 0, false)]
  }
  if (kind === 'spiral') {
    const centre = [middle, D - SPIRAL - 0.05]
    const at = (turn, r) => [centre[0] + Math.cos(turn) * r, centre[1] + Math.sin(turn) * r]
    const each = (2 * Math.PI) / 17
    return Array.from({ length: 17 }, (_, i) => {
      const from = -1.66 + i * each
      return { inner: [at(from, 0.16), at(from + each, 0.16)], outer: [0, 0.33, 0.67, 1].map((k) => at(from + each * k, SPIRAL)) }
    })
  }
  // Steps that fan around the turn: up to square corners (winder) or in a half circle (curved)
  const centre = D - middle
  const half = kind === 'curved' ? 0.5 : 0.08
  const at = (turn, r) => [middle - Math.cos(turn) * r, centre + Math.sin(turn) * r]
  const edge = (turn) => (kind === 'curved' ? at(turn, middle) : at(turn, middle / Math.max(Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn)))))
  const each = Math.PI / 5
  const fan = Array.from({ length: 5 }, (_, i) => {
    const turns = [0, 0.25, 0.5, 0.75, 1].map((k) => (i + k) * each)
    if (kind === 'winder') for (const corner of [Math.PI / 4, (3 * Math.PI) / 4]) if (corner > turns[0] && corner < turns.at(-1)) turns.push(corner)
    return { inner: [at(i * each, half), at((i + 1) * each, half)], outer: turns.sort((a, b) => a - b).map(edge) }
  })
  return [...straight(6, 0, centre, true, half), ...fan, ...straight(6, centre, 0, false, half)]
}

// The solid part under a step, with a smooth slope below
function under(material, { inner, outer }, top, low, high) {
  const between = (path, k) => Math.max(low + ((high - low) * k) / Math.max(path.length - 1, 1), 0)
  const around = [...outer.map(([x, z], k) => [x, z, between(outer, k)]), ...inner.map(([x, z], k) => [x, z, between(inner, k)]).reverse()]
  const position = []
  const quad = (a, b, c, d) => position.push(...a, ...b, ...c, ...a, ...c, ...d)
  around.forEach(([x, z, y], i) => {
    const [p, q, r] = around[(i + 1) % around.length]
    quad([x, y, -z], [p, r, -q], [p, top, -q], [x, top, -z])
  })
  const flat = around.map(([x, z]) => new THREE.Vector2(x, z))
  for (const face of THREE.ShapeUtils.triangulateShape(flat, [])) position.push(...face.flatMap((i) => [around[i][0], around[i][2], -around[i][1]]))
  // Which way round the corners run depends on the step, so turn everything outwards.
  if (THREE.ShapeUtils.area(flat) < 0) for (let i = 0; i < position.length; i += 9) for (let k = 0; k < 3; k++) [position[i + 3 + k], position[i + 6 + k]] = [position[i + 6 + k], position[i + 3 + k]]
  const n = around.length * 18
  for (let i = n; i < position.length; i += 9) for (let k = 0; k < 3; k++) [position[i + 3 + k], position[i + 6 + k]] = [position[i + 6 + k], position[i + 3 + k]] // seen from below
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  const uv = []
  for (let i = 0; i < position.length; i += 3) uv.push(position[i] + position[i + 2], position[i + 1] + (i >= n ? position[i + 2] : 0))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const area = ({ inner, outer }) => new THREE.Shape([...outer, ...[...inner].reverse()].map(([x, z]) => new THREE.Vector2(x, z)))
// Joins points that lie on one straight line
const simplify = (points) => points.filter((p, i) => {
  const [a, b] = [points[i - 1], points[i + 1]]
  if (!a || !b) return true
  const [u, v] = [new THREE.Vector3(...p).sub(new THREE.Vector3(...a)).normalize(), new THREE.Vector3(...b).sub(new THREE.Vector3(...p)).normalize()]
  return u.dot(v) < 0.9995
})

const RAIL = { glass: ['metal', 'metal'], bars: ['walnut', 'black'], turned: ['walnut', 'brass'], cable: ['wood', 'metal'], jali: ['walnut', 'base'], wood: ['walnut', 'wood'] }

export function stairs(s, { stairs: kind, stair_material: made, stair_rail: rail }, height, goesUp, comesUp, m) {
  const items = []
  const [x0, z0] = [s.x + LINING, s.z + LINING]
  const [W, D] = [s.width - LINING, s.depth - 2 * LINING]
  const rise = height / RISERS
  const [hand, post] = RAIL[rail].map((name) => m[name])
  const look = { hand, post: rail === 'turned' && made === 'marble' ? m.trim : post }
  const place = (list) => list.map(([u, v]) => [x0 + u, z0 + v])
  const all = steps(kind, W, D).map((step, i) => ({ ...step, inner: place(step.inner), outer: place(step.outer), y: (i + 1) * rise }))

  if (goesUp) {
    const top = { marble: m.stairStone, wood: m.wood, floating: m.walnut, iron: m.wood, concrete: m.concrete, glass: m.stepGlass }[made]
    const thick = { floating: 0.24, iron: 0.14, glass: 0.16 }[made] ?? 0.1
    const body = { marble: m.stairStone, wood: m.gypsum, concrete: m.concrete }[made]
    all.forEach((step, i) => {
      items.push(flatShape(top, area(step), step.y - thick, thick))
      if (body) items.push(step.landing ? flatShape(body, area(step), step.y - 0.62, 0.53) : under(body, step, step.y - thick + 0.01, i * rise - 0.42, (i + 1) * rise - 0.42))
      if (made === 'floating' && !step.landing) {
        const [a, b] = [mix(step.inner[0], step.inner.at(-1), 0.5), mix(step.outer[0], step.outer.at(-1), 0.5)]
        items.push(beam(m.light, ...[mix(a, b, 0.12), mix(a, b, 0.88)].map(([x, z]) => [x, step.y - thick - 0.02, z]), 0.08, 0.03))
      }
      if (made === 'marble' && kind !== 'spiral') {
        // A carpet down the middle
        const runner = { inner: [], outer: [] }
        const count = step.outer.length
        step.outer.forEach((p, k) => {
          const q = step.inner.length === 1 ? step.inner[0] : mix(step.inner[0], step.inner.at(-1), k / (count - 1))
          runner.inner.push(mix(q, p, 0.2))
          runner.outer.push(mix(q, p, 0.8))
        })
        const [a, b] = [runner.inner[0], runner.outer[0]]
        items.push(flatShape(m.accent, area(runner), step.y, 0.025), beam(m.accent, [a[0], step.y - rise / 2, a[1]], [b[0], step.y - rise / 2, b[1]], 0.04, rise + 0.03))
      }
    })

    // The edges as lines through the air, one point where each step begins
    const line = (edge) => all.flatMap((step) => step[edge].slice(0, step.landing ? undefined : -1).map(([x, z], k, path) => [x, step.y + (step.landing ? 0 : (rise * k) / path.length), z])).concat([[...all.at(-1)[edge].at(-1)].toSpliced(1, 0, height)])
    const [inner, outer] = [line('inner'), line('outer')]
    // The outer edge stands free where it isn't along a wall.
    const open = kind === 'spiral' ? outer : outer.filter(([x, , z]) => x > x0 + W - 0.02 && (z < z0 + D - 0.02 || all.some((step) => step.landing)))
    const along = (points, draw) => simplify(points).slice(0, -1).flatMap((p, i) => draw(p, simplify(points)[i + 1]))
    if (made === 'iron' || made === 'glass') {
      const plate = ([x, y, z], [p, q, r]) => (Math.hypot(p - x, r - z) < 0.05 ? [] : [beam(m.steel, [x, y - 0.3, z], [p, q - 0.3, r], 0.1, 0.72)])
      if (kind !== 'spiral') items.push(...along(inner, plate), ...along(outer, plate))
    }
    if (kind === 'spiral') items.push(cylinder(m.steel, x0 + W / 2, 0, z0 + D - SPIRAL - 0.05, 0.17, height + 3.2))
    const guard = (a, b) => (Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.15 ? [] : railing(m, rail, a, b, look))
    if (kind !== 'spiral') items.push(...along(inner, guard))
    items.push(...along(open.map(([x, y, z]) => [x - (kind === 'spiral' ? 0 : 0.08), y, z]), guard))
  }
  if (comesUp) {
    // Around the opening upstairs, except where the stairs arrive
    const right = x0 + W + 0.04
    const front = kind === 'spiral' ? stairHole({ ...s, side: 'left' }, kind).z0 : z0
    items.push(...railing(m, rail, [right, 0, front], [right, 0, z0 + D], look))
    if (kind === 'spiral') items.push(...railing(m, rail, [x0 + W / 2 + 0.7, 0, front - 0.04], [right, 0, front - 0.04], look))
    else if (!goesUp) items.push(...railing(m, rail, [x0, 0, z0 - 0.04], [x0 + W / 2, 0, z0 - 0.04], look))
  }
  return items
}
