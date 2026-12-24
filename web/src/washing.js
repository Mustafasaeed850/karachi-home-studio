// Washing area and water heaters
import * as THREE from 'three'
import { ball, beam, block, box, cutout, cylinder, pipe, tint, turned } from './parts.js'

const GARMENTS = {
  shirt: [[-0.35, 0], [-0.95, -0.35], [-0.75, -0.75], [-0.55, -0.62], [-0.55, -1.75], [0.55, -1.75], [0.55, -0.62], [0.75, -0.75], [0.95, -0.35], [0.35, 0]],
  kameez: [[-0.35, 0], [-1, -0.5], [-0.85, -0.85], [-0.55, -0.6], [-0.72, -2.9], [0.72, -2.9], [0.55, -0.6], [0.85, -0.85], [1, -0.5], [0.35, 0]],
  towel: [[-0.75, 0], [-0.75, -2], [0.75, -2], [0.75, 0]],
}
const TONES = ['#e8e2d4', '#c8553d', '#4a7c8c', '#e2b04a', '#7a9e6b', '#f3efe6', '#8a6fa0', '#d98f8f']

export function laundry(m, w, d) {
  const items = [box(m.paving, -w / 2, 0.02, 0, w, 0.1, d)]
  const wide = Math.min(w, 9)
  // Washing machine, sink and basket under a small roof
  const machine = -wide / 2 + 1.2
  const ring = (material, radius, z) => {
    const disc = cylinder(material, 0, 0, 0, radius, 0.06)
    disc.rotation.x = Math.PI / 2
    disc.position.set(machine, 1.45, -z)
    return disc
  }
  items.push(box(m.white, machine - 1, 0.1, 0.1, 2, 2.8, 1.85, 0.08), ring(m.metal, 0.72, 1.96), ring(m.screen, 0.55, 1.99), box(m.dark, machine - 0.85, 2.5, 1.93, 1.7, 0.28, 0.04, 0.02), ball(m.metal, machine + 0.6, 2.64, 1.98, 0.09))
  const sink = machine + 2.45
  items.push(box(m.concrete, sink - 1, 0.05, 0.1, 2, 1.9, 0.5), box(m.concrete, sink - 1.1, 1.9, 0.05, 2.2, 0.2, 1.8, 0.04), box(m.ceramic, sink - 0.95, 2.05, 0.2, 1.9, 0.5, 0.14), box(m.ceramic, sink - 0.95, 2.05, 1.6, 1.9, 0.5, 0.14), box(m.ceramic, sink - 0.95, 2.05, 0.2, 0.14, 0.5, 1.5), box(m.ceramic, sink + 0.81, 2.05, 0.2, 0.14, 0.5, 1.5), box(m.water, sink - 0.85, 2.3, 0.3, 1.7, 0.03, 1.3),
    pipe(m.metal, [[sink, 3.5, 0.05], [sink, 3.55, 0.6], [sink, 3.2, 0.75]], 0.05))
  if (wide > 6.4) items.push(turned(m.rug, sink + 2, 0.08, 1, [[0, 0], [0.6, 0], [0.8, 1.2], [0.86, 1.25], [0.72, 1.2], [0, 1.05]]), ball(m.linen, sink + 1.8, 1.25, 1, 0.4), ball(m.linen, sink + 2.25, 1.2, 0.85, 0.35))
  const roof = Math.min(wide, 6)
  for (const x of [-wide / 2 + 0.05, -wide / 2 + roof - 0.2]) items.push(box(m.metal, x, 0, 2.3, 0.15, 7, 0.15), beam(m.metal, [x + 0.07, 7.1, 2.45], [x + 0.07, 7.7, 0.05], 0.12))
  items.push(beam(m.frosted, [-wide / 2 + roof / 2, 7.22, 2.7], [-wide / 2 + roof / 2, 7.84, 0], roof + 0.3, 0.05))

  // Lines with clothes
  const lines = d > 4.6 ? [d * 0.68, d * 0.9] : [d * 0.86]
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) items.push(...lines.map((z) => cylinder(m.metal, x, 0, z, 0.07, 6)))
  let n = 0
  for (const z of lines) {
    items.push(beam(m.white, [-w / 2 + 0.1, 5.9, z], [w / 2 - 0.1, 5.9, z], 0.035))
    for (let x = -w / 2 + 1.2; x < w / 2 - 0.9; x += 1.95, n++) {
      const cloth = new THREE.Shape(Object.values(GARMENTS)[n % 3].map(([a, b]) => new THREE.Vector2(a, b)))
      items.push(tint(cutout(m.cloth, cloth, x, 5.88, z - 0.02, 0.05), TONES[n % TONES.length]), ...[-0.3, 0.3].map((dx) => block(m, '#c9a063', x + dx - 0.04, 5.78, z - 0.06, 0.08, 0.26, 0.12)))
    }
  }
  return items
}

export const gasGeyser = (m) => [
  cylinder(m.white, 0, 0.9, 1.05, 0.85, 4.2), turned(m.white, 0, 5.1, 1.05, [[0.85, 0], [0.8, 0.12], [0.3, 0.3], [0, 0.32]]), cylinder(m.metal, 0, 5.3, 1.05, 0.2, 2.4), turned(m.metal, 0, 7.8, 1.05, [[0.42, 0], [0.05, 0.25], [0, 0.25]]), cylinder(m.metal, 0, 1.3, 1.05, 0.87, 0.08), cylinder(m.metal, 0, 4.7, 1.05, 0.87, 0.08),
  ...[0, 2.1, 4.2].map((turn) => cylinder(m.black, Math.cos(turn) * 0.6, 0, 1.05 + Math.sin(turn) * 0.6, 0.07, 0.95)), box(m.dark, -0.35, 1.35, 1.85, 0.7, 0.6, 0.14, 0.03), ball(m.car2, 0, 1.65, 2.02, 0.09),
  pipe(m.metal, [[0.7, 4.8, 1.05], [1.05, 4.9, 0.7], [1.05, 5.1, 0.05]], 0.05), pipe(m.brass, [[-0.7, 4.8, 1.05], [-1.05, 4.9, 0.7], [-1.05, 5.1, 0.05]], 0.05), pipe(m.brass, [[0.3, 1.1, 1.6], [0.95, 0.6, 1.2], [0.95, 0.5, 0.05]], 0.04),
]
// Solar water heater: glass tubes under a tank, tilted to the sun
export function solarGeyser(m) {
  const items = [box(m.white, -2, 3.1, 1, 4, 1.35, 1.35, 0.5), box(m.collector, -1.85, 0, 0, 3.7, 0.02, 0.02)]
  for (let i = 0; i < 12; i++) items.push(beam(m.collector, [-1.8 + i * 0.327, 0.5, -2.6], [-1.8 + i * 0.327, 3.5, 1.3], 0.2))
  for (const x of [-1.95, 1.85]) items.push(beam(m.metal, [x + 0.05, 0.35, -2.7], [x + 0.05, 3.4, 1.4], 0.1), beam(m.metal, [x + 0.05, 0, 1.9], [x + 0.05, 3.3, 1.6], 0.1), beam(m.metal, [x + 0.05, 0, -2.6], [x + 0.05, 0.5, -2.6], 0.1))
  items.push(beam(m.metal, [-2, 0.42, -2.65], [2, 0.42, -2.65], 0.14))
  return items
}
