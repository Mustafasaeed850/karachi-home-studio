// The house in the camera picture of a phone (WebXR): on a table, or life size on the plot itself
import * as THREE from 'three'
import { makeMaterials } from './materials.js'
import { CUT, dispose, merge } from './parts.js'
import { piecesOf } from './pieces.js'

export const FOOT = 0.3048 // metres
export const TABLE = 0.6 // the longest side of the plot on a table, in metres
const clamp = THREE.MathUtils.clamp

// The pieces of the house in larger parts, because a phone draws a few large things faster than many small ones:
// [{ name: 'outside' | 'yards' | 'floor 0'…, floor, key, build() → a group }]. Words and the street stay out.
export function partsOf({ layout, spec }, materials) {
  const parts = new Map()
  for (const { name, floor, key, build } of piecesOf(layout, spec, materials.outside(spec), materials.room)) {
    if (name === 'street' || name === 'sizes' || name.startsWith('names')) continue
    const id = floor === undefined ? name : `floor ${floor}`
    if (!parts.has(id)) parts.set(id, { name: id, floor, key: '', pieces: [] })
    const part = parts.get(id)
    part.key += key
    part.pieces.push(build)
  }
  return [...parts.values()].map(({ pieces, ...part }) => ({
    ...part,
    build() {
      // The ceiling is off when you look into a floor from above, and the cut walls get their tops.
      const [whole, ceiling, tops] = ['', 'ceiling', 'tops'].map((name) => Object.assign(new THREE.Group(), { name }))
      for (const build of pieces) for (const [role, group] of Object.entries(build())) ({ ceiling, tops }[role] ?? whole).add(group)
      return merge(whole).add(merge(ceiling), merge(tops))
    },
  }))
}

// What floors and glass reflect: a bright place without a blue sky, which suits a room as well as a street
function softLight() {
  const shades = ['#8f8578', '#b3a797', '#efe9e0', '#ffffff', '#f3f3f1', '#e9ecef'].map((hex) => new THREE.Color(hex))
  const [wide, high] = [64, 32]
  const data = new Uint8Array(wide * high * 4)
  for (let i = 0; i < wide * high; i++) {
    const at = (Math.floor(i / wide) / (high - 1)) * (shades.length - 1)
    const { r, g, b } = shades[Math.floor(at)].clone().lerp(shades[Math.ceil(at)], at % 1).getRGB({}, THREE.SRGBColorSpace)
    data.set([r * 255, g * 255, b * 255, 255], i * 4)
  }
  return Object.assign(new THREE.DataTexture(data, wide, high), { colorSpace: THREE.SRGBColorSpace, mapping: THREE.EquirectangularReflectionMapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true })
}

export const canAR = async () => Boolean(await navigator.xr?.isSessionSupported('immersive-ar').catch(() => false))

// Starts the camera. `overlay` is the element with the buttons, which lies on top of the camera picture.
// `tell({ found, placed })` when a surface is found and when the house stands, `onEnd` when the camera is closed.
export async function startAR(design, overlay, { tell, onEnd }) {
  const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root: overlay } })
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.xr.enabled = true
  renderer.xr.setReferenceSpaceType('local')
  await renderer.xr.setSession(session)
  const source = await session.requestHitTestSource({ space: await session.requestReferenceSpace('viewer') })

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera()
  const reflections = new THREE.PMREMGenerator(renderer)
  scene.environment = reflections.fromEquirectangular(softLight()).texture

  // stand: where you put it. house: turned and sized, with the street at z = 0 as in every other view.
  const [stand, house] = [new THREE.Group(), new THREE.Group()]
  stand.visible = false
  stand.add(house)
  const sun = new THREE.DirectionalLight('#fff0d8', 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.32 }))
  shade.receiveShadow = true
  house.add(sun, sun.target, shade)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.09, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2fd3c5' }))
  ring.visible = false
  scene.add(stand, ring, new THREE.HemisphereLight('#e6eef4', '#cfc3ae', 1))

  const materials = makeMaterials()
  const built = new Map() // name of a part → { key, floor, group }
  let waiting = []
  let size = 'table'
  let floor = null // the floor that is open, or null for the whole house
  let zoom = 1
  let turn = 0
  let anchor = null
  let tapped = false
  let cut = null

  // How large, how high and which parts, after any change
  function arrange() {
    const { plot, floors } = design.layout
    const scale = size === 'life' ? FOOT : (TABLE * zoom) / Math.max(plot.width, plot.depth)
    const low = floor === null ? 0 : floors[floor].y
    house.scale.setScalar(scale)
    house.position.set(-plot.width / 2, -low, size === 'life' ? 0 : plot.depth / 2).multiplyScalar(scale).applyAxisAngle(THREE.Object3D.DEFAULT_UP, turn)
    house.rotation.y = turn
    for (const { floor: at, group, name } of built.values()) {
      // Inside a small closed house nothing can be seen, so it isn't drawn.
      group.visible = floor === null ? at === undefined || size === 'life' : at === floor || (name === 'yards' && floor === 0)
      for (const child of group.children) {
        if (child.name === 'ceiling') child.visible = floor === null
        if (child.name === 'tops') child.visible = floor !== null
      }
    }
    cut = floor === null ? null : new THREE.Plane(new THREE.Vector3(0, -1, 0), low + CUT)
    const far = Math.max(plot.width, plot.depth) * 0.9
    shade.position.set(plot.width / 2, low + 0.02, -plot.depth / 2)
    shade.scale.setScalar(far)
    shade.visible = size === 'table'
    sun.target.position.set(plot.width / 2, low, -plot.depth / 2)
    sun.position.copy(sun.target.position).add(new THREE.Vector3(-0.55, 0.95, 0.6).multiplyScalar(far))
    Object.assign(sun.shadow.camera, { left: -far * scale, right: far * scale, top: far * scale, bottom: -far * scale, near: 0.01, far: far * scale * 3 })
    sun.shadow.normalBias = 0.06 * scale
    sun.shadow.bias = -0.0004
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
  }

  function use(next) {
    design = next
    const parts = partsOf(design, materials)
    for (const [name, { group }] of built) {
      if (parts.some((part) => part.name === name && part.key === built.get(name).key)) continue
      group.removeFromParent()
      dispose(group)
      built.delete(name)
    }
    waiting = parts.filter(({ name }) => !built.has(name))
    if (floor >= design.layout.floors.length) floor = null
    arrange()
  }

  function place(hit, at) {
    stand.position.copy(at)
    // The street side looks at you.
    const eye = renderer.xr.getCamera().getWorldPosition(new THREE.Vector3())
    stand.rotation.y = Math.atan2(eye.x - stand.position.x, eye.z - stand.position.z)
    stand.visible = true
    anchor?.delete()
    anchor = null
    hit.createAnchor?.().then((made) => { anchor = made }, () => {}) // keeps it still while the phone learns more about the place
    renderer.shadowMap.needsUpdate = true
    tell({ found: true, placed: true })
  }

  // One finger turns the house, two fingers resize it, and a tap puts it down.
  const fingers = new Map()
  let moved = 0
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  const down = (e) => {
    if (e.target.closest('button')) return
    if (!fingers.size) moved = 0
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const move = (e) => {
    const old = fingers.get(e.pointerId)
    if (!old) return
    const [before, by] = [fingers.size === 2 ? apart() : 0, e.clientX - old.x]
    moved += Math.hypot(by, e.clientY - old.y)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (moved < 8 || !stand.visible) return
    if (fingers.size === 1) turn += by * 0.008
    else if (fingers.size === 2 && size === 'table') zoom = clamp((zoom * apart()) / Math.max(before, 1), 0.3, 6)
    arrange()
  }
  const up = (e) => {
    if (fingers.delete(e.pointerId) && !fingers.size && moved < 8) tapped = e.type === 'pointerup'
  }
  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up }
  for (const [name, listener] of Object.entries(listeners)) overlay.addEventListener(name, listener)

  let found = false
  renderer.setAnimationLoop((_, frame) => {
    if (!frame) return
    const space = renderer.xr.getReferenceSpace()
    const [hit] = frame.getHitTestResults(source)
    const at = hit?.getPose(space)?.transform.position
    if (at && tapped) place(hit, at)
    tapped = false
    ring.visible = Boolean(at) && !stand.visible
    if (at) ring.position.copy(at)
    if (Boolean(at) !== found && !stand.visible) tell({ found: (found = Boolean(at)), placed: false })
    const held = anchor && frame.trackedAnchors?.has(anchor) && frame.getPose(anchor.anchorSpace, space)
    if (held) stand.position.copy(held.transform.position)
    // One part in each frame, so the camera picture never stops
    const next = waiting.shift()
    if (next) {
      const group = next.build()
      house.add(group)
      built.set(next.name, { key: next.key, floor: next.floor, group })
      arrange()
    }
    stand.updateMatrixWorld()
    renderer.clippingPlanes = cut ? [cut.clone().applyMatrix4(house.matrixWorld)] : []
    renderer.render(scene, camera)
  })
  use(design)

  session.addEventListener('end', () => {
    renderer.setAnimationLoop(null)
    for (const [name, listener] of Object.entries(listeners)) overlay.removeEventListener(name, listener)
    for (const { group } of built.values()) dispose(group)
    reflections.dispose()
    renderer.dispose()
    onEnd()
  })
  return {
    use,
    // A table isn't the ground, so another size needs another place.
    setSize(next) {
      Object.assign(stand, { visible: false })
      anchor?.delete()
      ;[size, floor, zoom, turn, anchor, found] = [next, null, 1, 0, null, false]
      tell({ found, placed: false })
      arrange()
    },
    setFloor(next) { floor = next; arrange() },
    stop: () => session.end(),
  }
}
