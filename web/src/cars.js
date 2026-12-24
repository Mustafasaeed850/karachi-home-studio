// Cars, drawn 14 ft long with their nose to the street
import * as THREE from 'three'
import { box, placed } from './parts.js'

// Side outline of a car, drawn once and pulled across its width
function pulled(material, shape, width, bevel) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelOffset: -bevel * 0.6, bevelSegments: 4, curveSegments: 24 })
  const mesh = new THREE.Mesh(geometry.rotateY(Math.PI / 2), material)
  mesh.position.x = bevel - width / 2
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// Nose to the street, centred on x. Drawn 14 ft long, then shortened to fit.
export function car(m, x, z, length = 14, paint = 0) {
  const body = new THREE.Shape()
  const v = (points) => points.map(([a, b]) => new THREE.Vector2(a, b))
  body.moveTo(0.35, 0.75).splineThru(v([[0.05, 1.3], [0.2, 2.1], [0.9, 2.45], [2.6, 2.75], [4.2, 2.95]]))
  body.lineTo(11.6, 3.05).splineThru(v([[13.2, 2.95], [13.85, 2.5], [13.95, 1.6], [13.7, 0.8]]))
  for (const wheel of [11.2, 2.75]) body.lineTo(wheel + 1.25, 0.75).absarc(wheel, 1.05, 1.27, -0.24, Math.PI + 0.24, false)
  body.closePath()
  const cabin = new THREE.Shape()
  cabin.moveTo(3.7, 2.8).splineThru(v([[4.9, 3.75], [6.1, 4.45], [7.8, 4.7], [9.6, 4.5], [10.9, 3.8], [12.1, 2.95]]))
  cabin.closePath()
  const roof = new THREE.Shape()
  roof.moveTo(5.9, 4.4).splineThru(v([[7.8, 4.74], [9.8, 4.46]])).splineThru(v([[7.8, 4.6], [5.9, 4.4]]))
  const coat = m[`car${paint % 4}`]
  const items = [
    pulled(coat, body, 5.8, 0.3), pulled(m.carGlass, cabin, 4.9, 0.45), pulled(coat, roof, 4.3, 0.1),
    box(m.dark, -2.6, 0.55, 1.2, 5.2, 0.5, 11.6), box(m.screen, -1.5, 1.05, 0.02, 3, 0.55, 0.12, 0.05), box(m.linen, -0.7, 1.35, -0.02, 1.4, 0.35, 0.06), box(m.linen, -0.7, 1.6, 13.9, 1.4, 0.35, 0.06),
  ]
  for (const side of [-1, 1]) {
    items.push(box(m.headlight, side * 2.05 - 0.5, 1.95, 0.12, 1, 0.3, 0.3, 0.1), box(m.tail, side * 2.1 - 0.45, 2.1, 13.68, 0.9, 0.35, 0.25, 0.08), box(coat, side * 2.95 - 0.2, 2.95, 4.6, 0.4, 0.4, 0.5, 0.12),
      ...[6.6, 9.2].map((along) => box(m.metal, side * 2.9 - 0.04, 2.5, along, 0.08, 0.09, 0.5, 0.03)))
    for (const along of [2.75, 11.2]) {
      for (const [material, radius, wide, out] of [[m.tyre, 1.05, 0.65, 2.52], [m.metal, 0.66, 0.67, 2.53], [m.dark, 0.2, 0.69, 2.54]]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, wide, 32).rotateZ(Math.PI / 2), material)
        wheel.position.set(side * out, 1.05, -along)
        wheel.castShadow = true
        items.push(wheel)
      }
    }
  }
  const group = placed(items, x, z)
  group.scale.set(length < 13 ? 0.95 : 1, 1, length / 14)
  return group
}
