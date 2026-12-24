// What fills the gym, the home cinema and the playroom. Pieces have their backs at z = 0 and face +z.
import * as THREE from 'three'
import { ball, beam, block, box, card, cylinder, pillow, pipe, pseudo, tint, turned } from './parts.js'

const disc = (material, x, y, z, radius, thick) => {
  const mesh = cylinder(material, 0, 0, 0, radius, thick) // a wheel or weight that faces sideways
  mesh.rotation.z = Math.PI / 2
  mesh.position.set(x, y, -z)
  return mesh
}

// ---- gym ----

export const treadmill = (m) => [
  box(m.black, -1.35, 0.15, 0.7, 2.7, 0.35, 5.3, 0.1), box(m.tyre, -0.95, 0.5, 0.9, 1.9, 0.04, 5), ...[-1.3, 1.1].map((x) => box(m.metal, x, 0.48, 0.9, 0.2, 0.08, 4.9, 0.03)), box(m.black, -1.25, 0.2, 0.35, 2.5, 0.75, 1, 0.2),
  ...[-1.25, 1.25].flatMap((x) => [beam(m.metal, [x, 0.6, 0.9], [x, 4.1, 0.5], 0.14), beam(m.black, [x, 3.6, 0.5], [x, 3.4, 2.3], 0.13)]), box(m.black, -1.3, 3.9, 0.3, 2.6, 1.1, 0.16, 0.05), box(m.computer, -1, 4.08, 0.47, 2, 0.75, 0.01), box(m.accent, -0.3, 3.75, 0.5, 0.6, 0.12, 0.1, 0.03),
]
export const bike = (m) => [
  box(m.black, -0.9, 0, 0.6, 1.8, 0.16, 0.3, 0.05), box(m.black, -0.9, 0, 3.6, 1.8, 0.16, 0.3, 0.05), beam(m.black, [0, 0.15, 0.7], [0, 0.6, 3.7], 0.18, 0.25), disc(m.metal, 0, 1.25, 1.1, 0.85, 0.14), disc(m.accent, 0, 1.25, 1.1, 0.5, 0.18), beam(m.black, [0, 0.5, 2.4], [0, 3, 3], 0.18), box(m.dark, -0.42, 2.95, 2.55, 0.84, 0.22, 0.95, 0.1),
  beam(m.black, [0, 1.3, 1.1], [0, 3.6, 1], 0.18), pipe(m.black, [[-0.7, 3.75, 1.9], [-0.65, 3.8, 1.2], [0, 3.6, 0.95], [0.65, 3.8, 1.2], [0.7, 3.75, 1.9]], 0.07), box(m.screen, -0.4, 3.8, 0.75, 0.8, 0.5, 0.06, 0.02), disc(m.black, 0, 1.15, 2.1, 0.28, 0.5), ...[-1, 1].map((s) => box(m.metal, s * 0.35 - 0.16, 1.15 + s * 0.4, 1.95 - s * 0.1, 0.32, 0.08, 0.42, 0.03)),
]
// Two rows of dumbbells on a rack
export function weights(m, w) {
  const items = [...[-w / 2 + 0.1, w / 2 - 0.25].flatMap((x) => [box(m.black, x, 0, 0.1, 0.15, 3.3, 0.15), box(m.black, x, 0, 0.1, 0.15, 0.15, 1.7)])]
  for (const [y, z] of [[1, 0.9], [2.5, 0.55]]) {
    items.push(...[-0.35, 0.35].map((dz) => box(m.metal, -w / 2 + 0.1, y, z + dz, w - 0.2, 0.08, 0.1)))
    const count = Math.floor((w - 0.6) / 0.75)
    for (let i = 0; i < count; i++) {
      const x = -w / 2 + 0.5 + ((i + 0.5) * (w - 1)) / count
      const size = 0.17 + (i / count) * 0.12
      const handle = pipe(m.metal, [[x, y + 0.3, z - 0.35], [x, y + 0.3, z + 0.35]], 0.05)
      items.push(handle, ...[-0.42, 0.42].map((dz) => { const end = cylinder(m.black, 0, 0, 0, size + 0.06, 0.24); end.rotation.x = Math.PI / 2; end.position.set(x, y + 0.3, -(z + dz)); return end }))
    }
  }
  return items
}
// A bench under a loaded bar
export const benchPress = (m) => [
  box(m.accent, -0.55, 1.3, 1, 1.1, 0.28, 4.2, 0.1), box(m.black, -0.12, 0.2, 1.2, 0.24, 1.1, 0.24), box(m.black, -0.12, 0.2, 4.4, 0.24, 1.1, 0.24), box(m.black, -0.7, 0, 1.1, 1.4, 0.2, 0.3, 0.05), box(m.black, -0.7, 0, 4.4, 1.4, 0.2, 0.3, 0.05), box(m.black, -0.1, 0.5, 1.2, 0.2, 0.2, 3.4),
  ...[-1.6, 1.4].flatMap((x) => [box(m.black, x, 0, 0.7, 0.2, 3.5, 0.2), box(m.black, x, 0, 0.1, 0.2, 0.18, 1.6), box(m.metal, x, 3.3, 0.85, 0.2, 0.1, 0.25)]), pipe(m.metal, [[-3, 3.5, 1], [3, 3.5, 1]], 0.055),
  ...[-2.5, 2.5].flatMap((x) => [disc(m.black, x, 3.5, 1, 0.75, 0.16), disc(m.accent, x * 1.08, 3.5, 1, 0.55, 0.14), disc(m.metal, x * 1.13, 3.5, 1, 0.12, 0.12)]),
]
export const punchBag = (m, H) => [
  turned(m.leather, 0, 2.6, 0, [[0, 0], [0.5, 0], [0.58, 0.1], [0.58, 3.6], [0.5, 3.75], [0, 3.8]]), ...[3.1, 5.8].map((y) => cylinder(m.accent, 0, y, 0, 0.59, 0.22)), ...[0, 2.094, 4.189].map((turn) => pipe(m.metal, [[Math.cos(turn) * 0.45, 6.4, Math.sin(turn) * 0.45], [0, 7.1, 0]], 0.025)),
  cylinder(m.metal, 0, 7.1, 0, 0.03, H - 7.1), cylinder(m.black, 0, H - 0.12, 0, 0.35, 0.12),
]
export const yogaMat = (m, colour, x, z) => [block(m, colour, x - 1, 0.03, z - 2.9, 2, 0.05, 5.8, 0.02), tint(cylinder(m.painted, x + 0.6, 0.08, z - 2.3, 0.14, 0.75), '#d8dfe0')]
export const gymBall = (m, x, z) => [ball(m.accent, x, 1.08, z, 1.08)]
export const mirrorWall = (m, w) => [box(m.black, -w / 2 - 0.06, 0.9, 0, w + 0.12, 6.7, 0.05), ...Array.from({ length: Math.max(1, Math.round(w / 3.2)) }, (_, i, all = Math.max(1, Math.round(w / 3.2))) => box(m.mirror, -w / 2 + (i * w) / all + 0.02, 0.96, 0.05, w / all - 0.04, 6.58, 0.03))]

// ---- cinema ----

// A wide screen in a dark frame, with light behind it and speakers on both sides
export function bigScreen(m, w, H) {
  const wide = Math.min(w - 2.6, (H - 3.4) / 0.5)
  const [tall, y] = [wide * 0.5, 2.3]
  return [
    box(m.dark, -w / 2, 0, 0, w, H - 0.1, 0.12), box(m.light, -wide / 2 - 0.2, y - 0.2, 0.12, wide + 0.4, tall + 0.4, 0.05), box(m.black, -wide / 2 - 0.08, y - 0.08, 0.14, wide + 0.16, tall + 0.16, 0.12, 0.03), card(m.tv, -wide / 2, y, 0.27, wide, tall),
    ...[-1, 1].flatMap((s) => [box(m.black, s * (wide / 2 + 0.75) - 0.42, 0, 0.15, 0.84, 5.4, 1, 0.05), ...[1.6, 3, 4.4].map((at) => { const cone = cylinder(m.screen, 0, 0, 0, 0.3, 0.05); cone.rotation.x = Math.PI / 2; cone.position.set(s * (wide / 2 + 0.75), at, -1.17); return cone })]),
    box(m.black, -wide / 2 + 0.2, 0, 0.15, wide - 0.4, 1.5, 1.3, 0.04), box(m.light, -wide / 2 + 0.3, 0.02, 1.45, wide - 0.6, 0.04, 0.05), box(m.screen, -0.9, 1.5, 0.4, 1.8, 0.3, 0.8, 0.03),
  ]
}
// Reclining seats side by side, with cup holders
export function recliners(m, count) {
  const each = 2.75
  const half = (count * each) / 2 + 0.25
  const items = []
  for (let i = 0; i < count; i++) {
    const x = -half + 0.25 + (i + 0.5) * each
    items.push(box(m.leather, x - 1.05, 0.35, 0.4, 2.1, 1.05, 2.6, 0.2), box(m.leather, x - 1.05, 1, 0.1, 2.1, 2.7, 0.75, 0.26), box(m.leather, x - 0.8, 3.2, 0.22, 1.6, 0.65, 0.75, 0.25), box(m.leather, x - 0.95, 1.05, 2.9, 1.9, 0.35, 1.4, 0.15), pillow(m.accent, x, 1.45, 1.1, 1.3, 1, 0.42, 0.35))
  }
  for (let i = 0; i <= count; i++) {
    const x = -half + 0.25 + i * each
    items.push(box(m.leather, x - 0.3, 0.3, 0.3, 0.6, 1.75, 2.9, 0.16), cylinder(m.black, x, 2.02, 2.6, 0.17, 0.05), cylinder(m.light, x, 2.05, 2.6, 0.12, 0.02))
  }
  return items
}
export const projector = (m, H) => [cylinder(m.black, 0, H - 1.1, 0, 0.05, 1.1), box(m.white, -0.7, H - 1.65, -0.5, 1.4, 0.55, 1.2, 0.08), box(m.screen, -0.2, H - 1.55, 0.68, 0.4, 0.3, 0.06, 0.02)]
// Padded panels that keep the sound in, and a lamp that shines up and down
export const soundPanel = (m, w, tall) => [box(m.black, -w / 2, 1.2, 0, w, tall, 0.06), box(m.accent, -w / 2 + 0.06, 1.26, 0.03, w - 0.12, tall - 0.12, 0.2, 0.08)]
export const wallLamp = (m) => [cylinder(m.brass, 0, 5, 0.25, 0.18, 0.9), cylinder(m.light, 0, 5.9, 0.25, 0.14, 0.03), cylinder(m.light, 0, 4.97, 0.25, 0.14, 0.03)]

// ---- playroom ----

const TOYS = ['#e58a5f', '#5fa8b8', '#e7bd4e', '#8bb174', '#b98bc4']
export function teepee(m) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5.2, 4, 1, true, 0.55, Math.PI * 2 - 1.1).rotateY(Math.PI / 4), m.canvas)
  cone.position.set(0, 2.6, -2.1)
  cone.castShadow = cone.receiveShadow = true
  const feet = [0, 1, 2, 3].map((i) => [Math.cos(i * 1.571 + 0.785) * 2.1, Math.sin(i * 1.571 + 0.785) * 2.1])
  return [cone, ...feet.map(([x, z]) => beam(m.wood, [x, 0, 2.1 + z], [-x * 0.14, 6, 2.1 - z * 0.14], 0.12)), block(m, TOYS[0], -1.2, 0.02, 0.9, 2.4, 0.2, 2.4, 0.08), pillow(m.accent, -0.4, 0.2, 1.4, 1.2, 1.1, 0.45, 0.4), pillow(m.linen, 0.6, 0.2, 1.5, 1, 0.9, 0.4, 0.45), ...[0, 1, 2, 3, 4].map((i) => ball(m.lamp, -0.8 + i * 0.4, 2.9 + Math.abs(i - 2) * 0.35 * -1, 3.35 - Math.abs(i - 2) * 0.05, 0.06))]
}
// A round pit full of balls
export function ballPit(m, r) {
  const items = [turned(m.accent, 0, 0, r, [[0, 0], [r, 0], [r, 1.2], [r - 0.1, 1.3], [r - 0.35, 1.3], [r - 0.42, 1.2], [r - 0.42, 0.15], [0, 0.15]], 1, 40)]
  for (let i = 0; i < 90; i++) {
    const [out, turn] = [Math.sqrt(pseudo(i + 0.1)) * (r - 0.65), i * 2.4]
    items.push(tint(new THREE.Mesh(new THREE.SphereGeometry(0.22, 9, 6), m.painted), TOYS[i % 5]))
    items.at(-1).position.set(Math.cos(turn) * out, 0.75 + pseudo(i + 0.4) * 0.35, -(r + Math.sin(turn) * out))
  }
  return items
}
export function indoorSlide(m) {
  const items = [block(m, TOYS[1], -0.8, 3, 0, 1.6, 0.14, 1.5, 0.04), ...[-0.85, 0.71].flatMap((x) => [block(m, TOYS[2], x, 0, 0, 0.14, 4.3, 0.14, 0.03), block(m, TOYS[2], x, 0, 1.4, 0.14, 4.3, 0.14, 0.03), block(m, TOYS[2], x, 4.1, 0, 0.14, 0.14, 1.5, 0.03)])]
  const line = [[1.5, 3.1], [2.6, 2.5], [4, 1.3], [5.1, 0.55], [6, 0.4]]
  for (let i = 0; i < 4; i++) {
    const [[a, p], [b, q]] = [line[i], line[i + 1]]
    items.push(tint(beam(m.painted, [0, p, a], [0, q, b], 1.3, 0.1), TOYS[0]), ...[-0.7, 0.7].map((x) => tint(beam(m.painted, [x, p + 0.18, a], [x, q + 0.18, b], 0.1, 0.4), TOYS[0])))
  }
  items.push(...[0.75, 1.5, 2.25].map((y) => block(m, TOYS[3], -0.75, y, -0.12, 1.5, 0.12, 0.22, 0.03)))
  return items.map((part) => { part.position.z -= 0.15; return part })
}
export const softFloor = (m, x, z, nx, nz) => Array.from({ length: nx * nz }, (_, i) => block(m, TOYS[(i + Math.floor(i / nx) * 2) % 5], x + (i % nx) * 2 + 0.02, 0.01, z + Math.floor(i / nx) * 2 + 0.02, 1.96, 0.07, 1.96, 0.02))
export const playTable = (m, x, z) => [
  cylinder(m.white, x, 1.6, z, 1.5, 0.12), cylinder(m.wood, x, 0, z, 0.12, 1.6), cylinder(m.wood, x, 0, z, 0.8, 0.08), ...[0, 1, 2, 3].flatMap((i) => { const [a, b] = [x + Math.cos(i * 1.571 + 0.4) * 2.1, z + Math.sin(i * 1.571 + 0.4) * 2.1]; return [tint(cylinder(m.painted, a, 0.75, b, 0.52, 0.2), TOYS[i]), ...[0, 2.1, 4.2].map((t) => beam(m.wood, [a + Math.cos(t) * 0.4, 0, b + Math.sin(t) * 0.4], [a + Math.cos(t) * 0.25, 0.8, b + Math.sin(t) * 0.25], 0.09))] }),
  ...[[-0.6, 0.2], [-0.25, 0.35], [-0.4, -0.2], [0.5, 0.1]].map(([dx, dz], i) => block(m, TOYS[(i + 2) % 5], x + dx, 1.72, z + dz, 0.32, 0.32, 0.32, 0.03)), block(m, '#ffffff', x + 0.1, 1.72, z - 0.75, 0.7, 0.02, 0.5),
]
export const blackboard = (m, w) => [box(m.wood, -w / 2 - 0.12, 1.6, 0, w + 0.24, 3.3, 0.08, 0.02), box(m.night, -w / 2, 1.72, 0.06, w, 3.06, 0.05), box(m.wood, -w / 2, 1.55, 0.05, w, 0.1, 0.35, 0.02), ...[0, 1, 2].map((i) => block(m, TOYS[i], -w / 4 + i * 0.5, 1.65, 0.15, 0.3, 0.07, 0.07)),
  pipe(m.white, [[-w * 0.3, 2.6, 0.12], [-w * 0.3, 3.4, 0.12], [-w * 0.16, 3.9, 0.12], [0, 3.4, 0.12], [0, 2.6, 0.12], [-w * 0.3, 2.6, 0.12]], 0.025), pipe(m.white, [[w * 0.2, 3.6, 0.12], [w * 0.28, 3.8, 0.12], [w * 0.36, 3.6, 0.12], [w * 0.28, 3.4, 0.12]], 0.025, true)]
