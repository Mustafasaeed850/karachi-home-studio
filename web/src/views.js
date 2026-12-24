// Where to look from, so that something fills the picture
import * as THREE from 'three'

// Points a camera at a box from `turn` to the side of the street and `up` above the ground. `free` is the share of the
// picture's width and height that nothing covers, and `around` how much space to leave.
export function fit(camera, box, turn, up, [wide, high] = [1, 1], around = 1.06) {
  const target = box.getCenter(new THREE.Vector3())
  const way = new THREE.Vector3(Math.sin(turn) * Math.cos(up), Math.sin(up), Math.cos(turn) * Math.cos(up))
  const eye = new THREE.Object3D()
  eye.position.copy(target).add(way)
  eye.lookAt(target)
  eye.updateMatrixWorld()
  const inverse = eye.matrixWorld.clone().invert()
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const corner = new THREE.Vector3()
  let far = 0
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(inverse)
    const nearer = 1 - corner.z // than the middle of the box, which is 1 in front of the eye
    far = Math.max(far, nearer + Math.abs(corner.y) / tan / high, nearer + Math.abs(corner.x) / tan / (camera.aspect * wide))
  }
  return { position: target.clone().addScaledVector(way, far * around), target }
}

// From which side each part of the outside is seen best, as [turn, up, space around it]
const SIDES = {
  entrance: [0.3, 0.1, 1.5], garage_door: [-0.35, 0.14, 1.6], gate: [0.35, 0.22, 1.25], boundary: [0.5, 0.35, 1.05], carport: [-0.45, 0.4, 1.5], balcony: [0.45, 0.12, 1.35], front_yard: [0.35, 0.62, 1.15], back_yard: [Math.PI - 0.45, 0.98, 1.1],
  roof: [0.55, 0.62, 1.15], solar: [0.5, 0.8, 1.35], terrace: [0.5, 0.85, 1.1], railing: [0.55, 0.45, 1.05], shape: [0.5, 0.95, 1.02], walls: [0.62, 0.3, 1.05], windows: [0.4, 0.16, 1.02], washing: [0.5, 0.75, 1.9], geyser: [0.5, 0.6, 2.4],
}
export const sideOf = (thing) => SIDES[thing] ?? SIDES.walls

// The space taken up by everything that carries one of these numbers (see parts.js)
export function boundsOf(groups, numbers) {
  const wanted = new Set(numbers)
  const box = new THREE.Box3()
  const point = new THREE.Vector3()
  for (const group of groups) {
    group.updateWorldMatrix(true, true)
    group.traverse((o) => {
      const marks = o.geometry?.attributes.thing?.array
      if (!marks) return
      const p = o.geometry.attributes.position.array
      for (let i = 0; i < marks.length; i++) if (wanted.has(marks[i])) box.expandByPoint(point.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).applyMatrix4(o.matrixWorld))
    })
  }
  return box
}
