// Small photos of every design, made from the same 3D pieces as the house. They are taken in a worker (photographer.js).
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { bathroom, shower, toilet, tub, vanity } from './bathroom.js'
import { BEDS, WARDROBES } from './beds.js'
import { ceiling, chandelier, fan } from './ceilings.js'
import { START } from './choices.js'
import { leaves } from './doors.js'
import { buildRoom, curtains } from './inside.js'
import { counter, hood, kitchen, wallUnits } from './kitchen.js'
import { makeMaterials, over } from './materials.js'
import { buildOutside } from './outside.js'
import { box, dispose, inset, merge, numbersOf, placed, rim, slab, wallShape } from './parts.js'
import { diningSet, sofa, tvWall } from './seating.js'
import { stairs } from './stairs.js'
import { boundsOf, fit, sideOf } from './views.js'
import { buildTerrace, buildYards } from './yards.js'

const H = 9.6
const KIDS = ['girls', 'boys']

// A small room to show a layout in, seen from above with two of its walls
const NO_HOLES = { doors: [], openings: [] }
const cell = (w, d) => ({ id: 'photo', type: 'photo', floor: 0, x: 0, z: 0, width: w + 0.8, depth: d + 0.8 })
const inRoom = (m, w, d, make, doors = []) => {
  const room = cell(w, d)
  const r = inset(room)
  return { items: [...make(room, { ...NO_HOLES, doors }), box(m.wall, r.x0 - 0.3, 0, r.z1, w + 0.6, 6, 0.3), box(m.wall, r.x0 - 0.3, 0, r.z0, 0.3, 6, d)], front: true, bare: true, turn: 0.55, up: 0.95, area: [r.x0, r.x1, 0, 4.5, r.z0, r.z1] }
}
// Sink and cooker with cupboards above
const run = (m, style, cook = 1.7) => [...counter(m, style, 7.6, { sink: -2.4, cook }), ...wallUnits(m, style.cabinets, -3.8, cook - 1.3), ...wallUnits(m, style.cabinets, cook + 1.3, 3.8), ...hood(m, style.hood, cook, H)]

// How to take each photo: the pieces, and where the camera stands (`turn` to the side and `up`).
// Pieces have their backs at z = 0, and those marked `front` already face the camera. `area` is what should fill the photo, as [x0, x1, y0, y1, z0, z1].
const SHOTS = {
  sofa: (m, name) => ({ items: sofa(m, 7.4, name), turn: 0.5, up: 0.28 }),
  tv_wall: (m, name) => ({ items: tvWall(m, 9, H, name), turn: 0.3, up: 0.06 }),
  table: (m, name) => ({ items: [placed(diningSet(m, name, { round: 6, oval: 9.6, bench: 9.6 }[name] ?? 7, H), 0, 5)], turn: 0.6, up: 0.42, area: [-4, 4, 0.3, 4, 2, 8] }),
  bed: (m, name, style, room) => ({ items: BEDS[name](m, { bunk: 3.6, car: 4.2, house: 4.4 }[name] ?? (KIDS.includes(room) ? 4.4 : 5.9), KIDS.includes(room)), turn: 0.62, up: 0.36 }),
  wardrobe: (m, name) => ({ items: WARDROBES[name](m, m.wood, 6.4), turn: 0.4, up: 0.08 }),
  fan: (m, name) => ({ items: name === 'none' ? chandelier(m, H) : fan(m, name, H), sky: true, turn: 0.5, up: -0.45, area: [-1.8, 1.8, 7.2, 9.4, -1.4, 1.4] }),
  toilet: (m, name) => ({ items: toilet(m, name), turn: 0.62, up: 0.3 }),
  shower: (m, name) => ({ items: [...shower(m, name, 3.8, 3.4, H, 1), box(m.wall, -2.2, 0, 0, 0.3, 30, 9)], turn: -0.55, up: 0.16, area: [-1.9, 1.9, 0, 7.4, 0, 3.4] }),
  tub: (m, name) => ({ items: tub(m, name, { corner: 4.6, jacuzzi: 6 }[name] ?? 5.4, { corner: 4.6, jacuzzi: 4.6 }[name] ?? 2.7), turn: 0.45, up: 0.5 }),
  vanity: (m, name, style) => ({ items: vanity(m, name, style.mirror, { double: 5, pedestal: 2 }[name] ?? 3.2), turn: 0.42, up: 0.16 }),
  mirror: (m, name) => ({ items: vanity(m, 'cabinet', name, 3.2), turn: 0.3, up: 0.02, area: [-1.9, 1.9, 2.6, 7, 0, 1] }),
  closet: (m, name) => ({ items: name === 'walk_in' ? [placed(WARDROBES.open(m, m.wood, 5.4), 0, 0), placed(WARDROBES.mirror(m, m.wood, 3.6), -2.7, 3.9, -Math.PI / 2)] : WARDROBES.hinged(m, m.cabinet, 4), turn: name === 'walk_in' ? -0.6 : 0.4, up: 0.1 }),
  shape: (m, name, style) => inRoom(m, 7.4, 10.5, (room, layout) => bathroom(room, layout, { ...style, shape: name }, m, H), [{ floor: 0, rooms: ['photo', ''], axis: 'x', x: 4.1, z: 0, width: 2.4, height: 7, kind: 'door' }]),
  cabinets: (m, name, style) => ({ items: run(m, { ...style, cabinets: name }), turn: 0.35, up: 0.06, area: [-3.6, 0.4, 0, 7.4, 0, 2] }),
  backsplash: (m, name, style) => ({ items: run(m, { ...style, backsplash: name }), turn: 0.2, up: 0.02, area: [-3.4, 0.3, 2.6, 5.2, 0, 1] }),
  oven: (m, name, style) => ({ items: run(m, { ...style, oven: name }), turn: 0.35, up: 0.2, area: [0, 3.4, 0, 3.8, 0, 2.2] }),
  hood: (m, name, style) => ({ items: run(m, { ...style, hood: name }), turn: 0.4, up: 0.02, area: [-0.4, 3.8, 2.6, 7.6, 0, 1.6] }),
  layout: (m, name, style) => inRoom(m, 12, 12, (room, layout) => kitchen(room, layout, { ...style, layout: name }, m, H)),
  ceiling: (m, name, style) => ({ items: [ceiling({ type: 'photo', x: 0, z: 0, width: 16, depth: 13 }, { ...style, ceiling: name, fan: 'none' }, H, null, m), box(m.wall, 0.1, 0, 12.6, 15.8, H, 0.3), box(m.wall, 0.1, 0, 0, 0.3, H, 13), box(m.wall, 15.6, 0, 0, 0.3, H, 13)], front: true, bare: true, from: [8, 3.2, -4.6], to: [8, 10.2, 7.2], fov: 52 }),
  curtains(m, name) {
    const hole = { start: 2.6, end: 7.4, bottom: name === 'drapes' || name === 'sheer' ? 1.4 : 2.6, top: 7.4 }
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape(-30, 40, 30, [hole])), m.wall)
    wall.receiveShadow = true
    const day = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), new THREE.MeshBasicMaterial({ color: '#cfe3ee' }))
    day.position.set(5, 5, -1.5)
    return { items: [wall, day, rim(m.skirting, hole, 0.16, -0.07, 0.42), box(m.windows, 4.95, hole.bottom, 0.1, 0.1, hole.top - hole.bottom, 0.1), ...curtains(name, hole, 10, H, m)], front: true, bare: true, ground: true, turn: 0.35, up: 0.02, area: [1.4, 8.6, 0.4, 8.4, -0.4, 0] }
  },
  inner_door: (m, name) => ({ items: [...leaves(m, name, 3, 7, m.door), rim(m.skirting, { start: -1.5, end: 1.5, bottom: 0, top: 7 }, 0.3, -0.16, 0.3)], turn: 0.4, up: 0.04 }),
  stairs: (m, name, { fittings }) => climb(m, { ...fittings, stairs: name }), stair_material: (m, name, { fittings }) => climb(m, { ...fittings, stair_material: name }), stair_rail: (m, name, { fittings }) => climb(m, { ...fittings, stair_rail: name }),
}
SHOTS.main_door = SHOTS.inner_door
const climb = (m, fittings) => ({ items: stairs({ x: 0, z: 0, width: 6, depth: 10, side: 'left' }, fittings, 10.5, true, false, m), front: true, ground: true, turn: 0.75, up: 0.3, area: [0, 6, 0, 11, 0, 10] })

// ---- the studio ----

const [WIDE, TALL] = [360, 270]
const PAPER = '#eceaee'
let studio = null
function open() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: new OffscreenCanvas(WIDE, TALL) })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(PAPER)
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture
  const key = new THREE.DirectionalLight('#fff0dc', 2)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.05
  const day = new THREE.HemisphereLight('#e6eef4', '#cfc3ae', 0)
  const lamp = new THREE.PointLight('#fff1df', 0, 60, 1)
  lamp.castShadow = true
  lamp.shadow.normalBias = 0.05
  scene.add(key, key.target, day, lamp)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.28 }))
  ground.position.y = -0.4
  ground.receiveShadow = true
  return { renderer, scene, key, day, lamp, ground, camera: new THREE.PerspectiveCamera(26, WIDE / TALL, 0.1, 900), materials: makeMaterials() }
}

// Lights: `key` like a sun or a studio lamp from the side, `day` from everywhere, `lamp` in the middle of a room
function light(key, day = 0, lamp = 0, around = 0.75) {
  studio.key.intensity = key
  studio.day.intensity = day
  studio.lamp.intensity = lamp
  studio.scene.environmentIntensity = around
}

// The sun or studio lamp stands towards `way`, and its shadows cover this much space
function shine(middle, way, span) {
  const { key } = studio
  key.position.copy(middle).add(new THREE.Vector3(...way).multiplyScalar(span * 1.6))
  key.target.position.copy(middle)
  Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.1, far: span * 6 })
  key.shadow.camera.updateProjectionMatrix()
}

function stand(fov, position, target) {
  const { camera } = studio
  camera.fov = fov
  camera.rotation.set(0, 0, 0)
  camera.position.copy(position)
  if (target) camera.lookAt(target)
  camera.updateProjectionMatrix()
}

function snap(set) {
  const { renderer, scene, camera } = studio
  scene.add(set)
  renderer.render(scene, camera)
  scene.remove(set)
  return renderer.domElement.convertToBlob({ type: 'image/jpeg', quality: 0.88 })
}

// One design of something, such as a sofa. `style` holds the other choices in the room.
function thing({ part, name, style, fittings, room }) {
  const spec = { ...START, fittings: { ...START.fittings, ...fittings } }
  const look = { ...START.interior.lounge, ...START.interior.kitchen, ...START.interior.bathroom, ...style, [part]: name }
  const m = over(studio.materials.outside(spec), studio.materials.room(look))
  const { items, turn = 0.5, up = 0.25, sky, front, bare, ground = !sky && !front, area, from, to, fov } = SHOTS[part](m, name, { ...look, fittings: spec.fittings }, room)
  const set = new THREE.Group().add(...items)
  const size = area ? new THREE.Box3(new THREE.Vector3(area[0], area[2], -area[5]), new THREE.Vector3(area[1], area[3], -area[4])) : new THREE.Box3().setFromObject(set)
  const far = { x0: -40, x1: 60, z0: -40, z1: 60 }
  if (sky) set.add(slab(m.ceiling, far, H))
  if (ground || (front && !bare)) set.add(slab(m.floor, far, -0.005))
  else if (bare && area) set.add(slab(m.floor, { x0: area[0], x1: area[1], z0: area[4], z1: area[5] }, 0))
  if (!sky && !front) set.add(box(m.wall, -40, 0, -0.32, 80, 40, 0.3))
  if (!front) set.rotation.y = Math.PI // everything faces the camera
  set.updateMatrixWorld(true)
  size.applyMatrix4(set.matrixWorld)
  if (from) stand(fov, new THREE.Vector3(from[0], from[1], -from[2]), new THREE.Vector3(to[0], to[1], -to[2]))
  else {
    stand(26, studio.camera.position)
    const { position, target } = fit(studio.camera, size, turn, up)
    stand(26, position, target)
  }
  light(from ? 0.7 : 2, 0, 0, sky || from ? 1.15 : 0.75)
  shine(size.getCenter(new THREE.Vector3()), [-0.5, sky || from ? -0.6 : 1.1, 1.1], Math.min(size.getSize(new THREE.Vector3()).length() * 0.8 + 1, 14))
  const photo = snap(set)
  dispose(set)
  return photo
}

// Your own house, seen from where the changed part shows best. One house gives many photos, so the last two are kept.
const houses = new Map()
async function house({ part, plan, spec }) {
  if (!houses.has(plan)) {
    const reply = await fetch('/api/design', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(spec) })
    if (!reply.ok) return null
    const { layout } = await reply.json()
    const m = studio.materials.outside(spec)
    const set = merge(new THREE.Group().add(buildOutside(layout, spec, m), buildTerrace(layout, spec, m), buildYards(layout, spec, m)))
    for (const [old, { set }] of houses) {
      if (houses.size < 2) break
      dispose(set)
      houses.delete(old)
    }
    houses.set(plan, { layout, set })
  }
  const { layout, set } = houses.get(plan)
  studio.materials.outside(spec)
  const { plot, floors } = layout
  const top = floors.at(-1).y + floors.at(-1).height
  const whole = new THREE.Box3(new THREE.Vector3(0, 0, -plot.depth), new THREE.Vector3(plot.width, top + 3, 0))
  const found = boundsOf([set], numbersOf(part))
  const [turn, up, around] = found.isEmpty() ? [0.44, 0.2, 0.92] : sideOf(part)
  stand(30, studio.camera.position)
  const { position, target } = fit(studio.camera, found.isEmpty() ? whole : found, turn, up, undefined, around)
  stand(30, position, target)
  light(3.6, 1.3, 0, 0.5)
  shine(whole.getCenter(new THREE.Vector3()), [-0.52, 0.7, 0.62], Math.max(plot.width, plot.depth, top) * 0.8)
  return snap(new THREE.Group().add(...set.children.length ? [set] : [], studio.ground))
}

// Your own room with other choices, seen from where you stand
function room({ room: id, spec, layout, eye }) {
  const here = layout.rooms.find((r) => r.id === id)
  const { y, height } = layout.floors[here.floor]
  const { shell, things, ceiling } = buildRoom(here, layout, spec, studio.materials.outside(spec), studio.materials.room)
  const set = new THREE.Group().add(...[shell, things, ceiling].filter(Boolean))
  stand(74, new THREE.Vector3(eye.x, eye.y, -eye.z))
  studio.camera.rotation.set(eye.pitch, eye.yaw, 0, 'YXZ')
  studio.scene.background.set('#a8a29f') // seen through the doors
  light(0, 0.7, 9 + Math.min(here.width * here.depth * 0.02, 11), 0.4)
  studio.lamp.position.set(here.x + here.width / 2, y + height - 2.6, -(here.z + here.depth / 2))
  const photo = snap(set)
  studio.scene.background.set(PAPER)
  dispose(set)
  return photo
}

const KINDS = { thing, house, room }
// Takes one photo and returns it as a file, or null when the design isn't possible
export async function shoot(job) {
  studio ??= open()
  return KINDS[job.kind](job)
}
