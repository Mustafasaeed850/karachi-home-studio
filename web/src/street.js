// The street and the neighbourhood around the plot
import * as THREE from 'three'
import { car } from './cars.js'
import { ball, beam, box, cylinder, foliage, placed, pseudo } from './parts.js'

const branch = (m, from, to, thick) => {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)]
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(thick * 0.55, thick, a.distanceTo(b), 10), m.trunk)
  mesh.position.copy(a).lerp(b, 0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function tree(m, x, z, size) {
  const group = new THREE.Group()
  const fork = [0.3, 6.5, 0]
  group.add(branch(m, [0, -0.6, 0], fork, 0.55))
  for (let i = 0; i < 7; i++) {
    const turn = i * 2.4 + x
    const out = i ? 3 + pseudo(i + x) * 1.8 : 0
    const tip = [Math.cos(turn) * out, 10 + pseudo(i * 3 + x) * 4 + (i ? 0 : 2), Math.sin(turn) * out]
    group.add(branch(m, fork, tip, 0.24), foliage(m.leaf, tip[0], tip[1] + 0.5, -tip[2], 2.7 + pseudo(i + 7) * 0.9, 420, 0.42, i * 31 + x, 0.75))
  }
  group.position.set(x, 0, -z)
  group.scale.setScalar(size)
  return group
}

// Date palm: arched fronds on a tall trunk
export function palm(m, x, z, size) {
  const group = new THREE.Group()
  group.add(branch(m, [0, -0.6, 0], [0.5, 17, 0.3], 0.6))
  for (let i = 0; i < 26; i++) {
    const lift = 1.25 - (i / 26) * 1.7
    const frond = new THREE.PlaneGeometry(8.5, 2.3, 10, 2).rotateX(-Math.PI / 2).translate(4.25, 0, 0)
    const p = frond.attributes.position
    for (let k = 0; k < p.count; k++) {
      const t = p.getX(k) / 8.5
      p.setXYZ(k, p.getX(k) * (1 - 0.16 * t), t * lift * 5 - t * t * 5.2 - Math.abs(p.getZ(k)) * 0.45, p.getZ(k) * Math.sin(Math.PI * Math.min(t + 0.12, 1)) ** 0.6)
    }
    frond.computeVertexNormals()
    frond.setAttribute('color', new THREE.Float32BufferAttribute(new Array(p.count * 3).fill(0.75 + pseudo(i) * 0.25), 3))
    const mesh = new THREE.Mesh(frond, m.frond)
    mesh.position.set(0.5, 17, 0.3)
    mesh.rotation.y = i * 2.4
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  group.position.set(x, 0, -z)
  group.scale.setScalar(size)
  return group
}

function neighbour(m, n, x, z, width, depth) {
  const storeys = 1 + Math.floor(pseudo(n) * 3)
  const top = storeys * 10.5 - 0.4
  const walls = m[`city${n % 3}`]
  const items = [
    box(walls, x, -0.4, z, width, storeys * 10.5, depth), box(m.cityRoof, x - 0.3, top - 0.5, z - 0.3, width + 0.6, 0.55, depth + 0.6),
    box(walls, x, top, z, width, 0.9, 0.5), box(walls, x, top, z + depth - 0.5, width, 0.9, 0.5), box(m.cityRoof, x + width - 9, top, z + depth - 13, 8, 8, 11),
  ]
  if (n % 2) items.push(cylinder(m.tank, x + width - 5, top + 8, z + depth - 7, 2, 4), cylinder(m.tank, x + width - 5, top + 12, z + depth - 7, 2, 0.8, 0.8))
  return items
}

const streetLight = (m, x, z, way) => [cylinder(m.black, x, -0.4, z, 0.22, 20, 0.12), beam(m.black, [x, 19.4, z], [x, 20.6, z + way * 5], 0.16), box(m.black, x - 0.35, 20.5, z + way * 5 - 1, 0.7, 0.25, 2), ball(m.lamp, x, 20.45, z + way * 5, 0.25)]

export function buildStreet(layout, m) {
  const street = new THREE.Group()
  const { width, depth } = layout.plot
  street.add(box(m.ground, -500, -1.2, -500, 1000, 0.8, 1000 + depth))
  street.add(box(m.paving, -300, -0.4, -5, 600, 0.36, 4.6), box(m.kerb, -300, -0.4, -5.6, 600, 0.4, 0.6))
  street.add(box(m.road, -300, -0.4, -36, 600, 0.08, 30.4))
  street.add(box(m.kerb, -300, -0.4, -36.6, 600, 0.4, 0.6))
  for (let x = -290; x < 290; x += 20) street.add(box(m.roadLine, x, -0.33, -21, 9, 0.03, 0.4))

  street.add(tree(m, -12, -2.6, 1), palm(m, width + 27, -2.6, 0.95), palm(m, -36, -2.6, 1.05), tree(m, width + 54, -2.6, 1.05), tree(m, -70, -2.6, 0.95))
  street.add(...streetLight(m, -22, -4.6, -1), ...streetLight(m, width + 24, -4.6, -1))
  // Parked along the far side of the road
  for (const [at, paint] of [[width + 30, 0], [-34, 2]]) street.add(placed([car(m, 0, -7, 14, paint)], at, -31.5, Math.PI / 2, -0.32))

  // The rest of the neighbourhood
  let n = 0
  for (const row of [depth + 24, depth + 74, depth + 124]) {
    for (let x = -190; x < 190; x += 36) street.add(...neighbour(m, ++n, x + pseudo(n) * 5, row + pseudo(n + 40) * 6, 26 + pseudo(n + 9) * 5, 36))
  }
  for (let k = 0; k < 4; k++) {
    street.add(...neighbour(m, ++n, -58 - k * 36, 6, 29, Math.max(depth - 10, 30)), ...neighbour(m, ++n, width + 28 + k * 36, 6, 29, Math.max(depth - 10, 30)))
  }
  return street
}

// Houses on the other side of the road. They would stand in the way of the outside view, so they only show through the windows.
export function buildAcross(layout, m) {
  const across = new THREE.Group().add(box(m.paving, -300, -0.4, -41.2, 600, 0.36, 4.6))
  for (let k = 0; k < 10; k++) across.add(...neighbour(m, k + 200, layout.plot.width / 2 - 190 + k * 38, -84, 32, 38))
  across.add(tree(m, -6, -39, 0.9), palm(m, layout.plot.width + 16, -39, 0.9), tree(m, layout.plot.width + 58, -39, 1), palm(m, -52, -39, 1))
  return across
}
