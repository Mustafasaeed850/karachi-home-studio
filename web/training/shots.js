// Training pictures for the photo reader: random designs of our own 3D houses, taken the way people photograph a house.
// Each picture comes with the truth about it: the design, which part of the house is where, and how much of each thing shows.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OPTIONS, START } from '../src/choices.js'
import { HOUSES, withHouse } from '../src/houses.js'
import { makeMaterials } from '../src/materials.js'
import { COLOURS, put } from '../src/menu.js'
import { buildOutside } from '../src/outside.js'
import { box, dispose, merge, thingOf } from '../src/parts.js'
import { limitOf, withPlot } from '../src/plot.js'
import { buildAcross, buildStreet, palm, tree } from '../src/street.js'
import { fit } from '../src/views.js'
import { buildPlot, buildTerrace, buildYards } from '../src/yards.js'

const SIZE = 336 // pixels, square like the pictures the model looks at
const FINE = 112 // pixels of the picture that shows the parts
const VIEWS = 4 // pictures of each house
const GRID = 14 // squares in a row that the model looks at

// ---- chance, the same every time for the same number ----

let seed = 0
function random() {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
}
const between = (from, to) => from + (to - from) * random()
const any = (list) => list[Math.floor(random() * list.length)]
const chance = (share) => random() < share

// ---- a random design ----

const LOOKS = ['architecture', 'entrance', 'wall_material', 'window_style', 'roof', 'roof_tiles', 'railing', 'garage_door', 'carport', 'gate', 'boundary', 'front_yard']
const PAINTS = ['wall_colour', 'trim_colour', 'window_colour', 'door_colour']

// A colour from the page, a little changed
const paint = (field) => `#${new THREE.Color(any(COLOURS[field])[0]).offsetHSL(between(-0.02, 0.02), between(-0.1, 0.1), between(-0.07, 0.07)).getHexString()}`
const paints = (share) => Object.fromEntries(PAINTS.filter(() => chance(share)).map((field) => [field, paint(field)]))

function design(areas) {
  const use = chance(0.88) ? 'house' : 'commercial'
  const area = any(Object.keys(areas))
  let spec = withPlot(START, areas, { use, area, size: any(Object.keys(areas[area][use].sizes).map(Number)) })
  spec = withHouse(spec, any(Object.keys(HOUSES[use])))
  // Half of the houses keep a ready-made design, the others are a mix of everything.
  const mix = chance(0.5) ? 0 : between(0.2, 1)
  const changes = {
    storeys: Math.ceil(random() * limitOf(areas[area][use], spec.plot.area_sqyd).max_storeys), balcony: any(['none', 'room', 'full']), roof_terrace: chance(0.4), parking: Math.floor(between(0, 4)),
    bedrooms: Math.ceil(random() * 5), door_position: any(['left', 'middle', 'right']), solar: { ...spec.solar, kw: chance(0.7) ? 0 : 5 }, geyser: any(['none', 'gas', 'solar']), washing_area: chance(0.5),
  }
  for (const field of LOOKS) if (chance(mix)) changes[field] = any(OPTIONS[field])[0]
  return { spec: put(put(spec, changes), paints(0.5)), mix }
}

// ---- which part of the house a material belongs to ----

export const PARTS = ['sky', 'wall', 'trim', 'roof', 'glass', 'frame', 'door', 'plants', 'ground', 'boundary', 'other']
const MADE_OF = {
  wall: ['wall', 'front'], trim: ['trim', 'base', 'beams', 'jali', 'jaliWhite'], roof: ['roof', 'clayRoof'], glass: ['glass', 'bronzeGlass', 'spandrel', 'frosted', 'shade'], frame: ['windows', 'shutter'], door: ['door', 'doorJali'],
  plants: ['leaf', 'flower', 'marigold', 'rose', 'lavender', 'frond', 'lawn', 'blades', 'trunk'], ground: ['ground', 'plot', 'kerb', 'road', 'roadLine', 'paving', 'deck', 'soil', 'sand', 'concrete', 'roofTop'],
}
const partOf = (name) => Object.keys(MADE_OF).find((part) => MADE_OF[part].includes(name)) ?? 'other'

function namesOf(m) {
  const names = new Map()
  for (let at = m; at && at !== Object.prototype; at = Object.getPrototypeOf(at)) for (const [name, { value }] of Object.entries(Object.getOwnPropertyDescriptors(at))) if (value?.isMaterial) names.set(value, name)
  return names
}

// Shows a part's number in red and the number of the thing in green and blue
const coded = new Map()
function code(part, map) {
  const key = `${part} ${map?.uuid}`
  if (!coded.has(key)) coded.set(key, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { map: { value: map } }, toneMapped: false,
    vertexShader: 'attribute float thing; varying vec2 at; varying float number; void main() { at = uv; number = thing; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; varying vec2 at; varying float number; void main() { ${map ? 'if (texture2D(map, at).a < 0.5) discard;' : ''} float n = floor(number + 0.5); gl_FragColor = vec4(${PARTS.indexOf(part)}.0, mod(n, 256.0), floor(n / 256.0), 255.0) / 255.0; }`,
  }))
  return coded.get(key)
}

// ---- the studio ----

let studio
function open() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: new OffscreenCanvas(SIZE, SIZE) })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  const scene = new THREE.Scene()
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture
  const [sun, day] = [new THREE.DirectionalLight('#fff0dc', 3), new THREE.HemisphereLight('#e6eef4', '#cfc3ae', 1)]
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.05
  scene.add(sun, sun.target, day)
  return { renderer, scene, sun, day, sky: new OffscreenCanvas(256, 256), fine: new THREE.WebGLRenderTarget(FINE, FINE, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), camera: new THREE.PerspectiveCamera(), materials: makeMaterials() }
}

const SKIES = [['#4f8fd0', '#cfe3f2', 4], ['#7fb2de', '#e4eef5', 4], ['#a9c8e2', '#f1f3f2', 3.4], ['#c9d3da', '#e8ebec', 1.6], ['#e9ebec', '#f5f5f4', 0.8], ['#8d99a3', '#c9ced1', 0.6], ['#6f87b5', '#f3c79c', 2.6]] // top, horizon and strength of the sun
function weather() {
  const { sky, scene, sun, day, renderer } = studio
  const [top, low, strength] = any(SKIES)
  const pen = sky.getContext('2d')
  const fade = pen.createLinearGradient(0, 0, 0, 200)
  fade.addColorStop(0, top)
  fade.addColorStop(1, low)
  pen.fillStyle = fade
  pen.fillRect(0, 0, 256, 256)
  for (let i = chance(0.5) ? 0 : 70; i > 0; i--) {
    const [x, y, r] = [random() * 256, 20 + random() * 130, 8 + random() * 26]
    const puff = pen.createRadialGradient(x, y, 0, x, y, r)
    puff.addColorStop(0, 'rgb(255 255 255 / 0.22)')
    puff.addColorStop(1, 'rgb(255 255 255 / 0)')
    pen.fillStyle = puff
    pen.fillRect(x - r, y - r, r * 2, r * 2)
  }
  scene.background?.dispose()
  scene.background = new THREE.CanvasTexture(sky)
  scene.background.colorSpace = THREE.SRGBColorSpace
  sun.intensity = strength * between(0.8, 1.15)
  sun.color.set(low).lerp(new THREE.Color('#fff4e2'), 0.8)
  day.intensity = between(1, 1.7) + (strength < 2 ? 1 : 0)
  scene.environmentIntensity = between(0.35, 0.7)
  renderer.toneMappingExposure = between(0.75, 1.25)
}

function surroundings(layout, m) {
  const { width, depth } = layout.plot
  const group = new THREE.Group()
  if (chance(0.55)) {
    group.add(buildStreet(layout, m))
    if (chance(0.5)) group.add(buildAcross(layout, m))
  } else group.add(box(any([m.lawn, m.lawn, m.ground, m.paving]), -500, -0.44, -500, 1000, 0.1, 1000 + depth))
  for (let i = Math.floor(random() * 7); i > 0; i--) group.add((chance(0.7) ? tree : palm)(m, any([between(-60, -8), between(width + 8, width + 60), between(0, width)]), between(depth + 8, depth + 40), between(0.8, 1.7)))
  if (chance(0.25)) group.add(tree(m, between(-6, width + 6), between(-16, -5), between(0.6, 1.1))) // stands in front of the house
  return group
}

const dark = (layout, m) => layout.rooms.filter((r) => r.type !== 'porch').map((r) => box(m.shade, r.x + 0.4, layout.floors[r.floor].y + 0.1, r.z + 0.4, r.width - 0.8, layout.floors[r.floor].height - 0.4, r.depth - 0.8)) // rooms look dark from outside

function build(layout, spec, m) {
  const set = merge(new THREE.Group().add(buildOutside(layout, spec, m), buildTerrace(layout, spec, m), buildYards(layout, spec, m), buildPlot(layout, m), ...dark(layout, m)))
  const around = merge(surroundings(layout, m))
  const names = namesOf(m)
  const all = new THREE.Group()
  for (const [group, far] of [[set, false], [around, true]]) for (const mesh of group.children.filter((o) => o.isMesh)) {
    const part = partOf(names.get(mesh.material))
    mesh.userData = { real: mesh.material, coded: code(far && !['plants', 'ground'].includes(part) ? 'other' : part, mesh.material.alphaTest ? mesh.material.map : null) }
    all.add(mesh)
  }
  return all
}

// Somewhere in the street, or a little higher
function stand(layout) {
  const { camera, sun } = studio
  const [ground, top] = [layout.floors[0], layout.floors.at(-1)]
  const high = top.y + top.height
  const middle = new THREE.Vector3(ground.x + ground.width / 2, high / 2, -(ground.z + 12))
  const area = new THREE.Box3(new THREE.Vector3(ground.x, 0, -(ground.z + Math.min(ground.depth, 26))), new THREE.Vector3(ground.x + ground.width, high + 5, -ground.z))
  camera.aspect = any([4 / 3, 4 / 3, 3 / 2, 3 / 2, 16 / 9, 1, 3 / 4]) // pressed into a square, as the model sees every photo
  camera.fov = between(26, 60)
  const { position, target } = fit(camera, area, between(-0.95, 0.95), chance(0.7) ? between(0.01, 0.1) : between(0.1, 0.5), undefined, between(0.62, 1.35))
  position.y = Math.max(position.y, between(4.5, 6.5))
  target.add(new THREE.Vector3(between(-0.12, 0.12) * ground.width, between(-0.12, 0.14) * high, 0))
  camera.position.copy(position)
  camera.lookAt(target)
  camera.near = 1
  camera.far = 900
  camera.updateProjectionMatrix()
  const span = Math.max(layout.plot.width, layout.plot.depth, high) * 0.85
  sun.position.copy(middle).add(new THREE.Vector3(between(-1.1, 1.1), between(0.4, 1.3), between(-0.2, 1)).normalize().multiplyScalar(span * 2))
  sun.target.position.copy(middle)
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.1, far: span * 5 })
  sun.shadow.camera.updateProjectionMatrix()
}

// How often each part is in every square, and how much of the picture each thing takes up
function truth(all) {
  const { renderer, scene, camera, fine } = studio
  const { background } = scene
  for (const mesh of all.children) mesh.material = mesh.userData.coded
  scene.background = null
  renderer.setRenderTarget(fine)
  renderer.setClearColor(0, 0)
  renderer.clear()
  renderer.render(scene, camera)
  const pixels = new Uint8Array(FINE * FINE * 4)
  renderer.readRenderTargetPixels(fine, 0, 0, FINE, FINE, pixels)
  renderer.setRenderTarget(null)
  scene.background = background
  for (const mesh of all.children) mesh.material = mesh.userData.real
  const step = FINE / GRID
  const squares = new Uint8Array(GRID * GRID * PARTS.length)
  const seen = {}
  for (let y = 0; y < FINE; y++) for (let x = 0; x < FINE; x++) {
    const i = ((FINE - 1 - y) * FINE + x) * 4 // the first row is at the bottom
    const { thing } = thingOf(pixels[i + 1] + pixels[i + 2] * 256) ?? {}
    const part = ['boundary', 'gate'].includes(thing) ? PARTS.indexOf('boundary') : pixels[i]
    squares[(Math.floor(y / step) * GRID + Math.floor(x / step)) * PARTS.length + part]++
    if (thing) seen[thing] = (seen[thing] ?? 0) + 1
  }
  for (const thing in seen) seen[thing] = +(seen[thing] / FINE ** 2).toFixed(4)
  return { squares: btoa(String.fromCharCode(...squares)), seen }
}

const inText = (blob) => blob.arrayBuffer().then((bytes) => btoa(Array.from(new Uint8Array(bytes), (b) => String.fromCharCode(b)).join('')))

self.onmessage = async ({ data: { from, to } }) => {
  studio ??= open()
  const { renderer, scene, camera, materials } = studio
  const areas = await (await fetch('/api/areas')).json()
  for (let n = from; n < to; n++) {
    seed = n * 7919 + 1
    let layout, made
    do {
      made = design(areas)
      const reply = await fetch('/api/design', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(made.spec) })
      layout = reply.ok ? (await reply.json()).layout : null
    } while (!layout)
    let { spec } = made
    const all = build(layout, spec, materials.outside(spec))
    scene.add(all)
    const shots = []
    for (let view = 0; view < VIEWS; view++) {
      spec = put(spec, view && spec.wall_material === 'paint' ? paints(0.8) : {}) // plain paint changes on the spot
      materials.outside(spec)
      weather()
      stand(layout)
      renderer.render(scene, camera)
      const picture = await inText(await renderer.domElement.convertToBlob({ type: 'image/jpeg', quality: 0.86 }))
      const { interior, rooms, measurements, materials: _, ...shown } = spec
      shots.push({ name: `${n}-${view}`, picture, about: { ...shown, mix: made.mix, aspect: camera.aspect, floors: layout.floors.length, ...truth(all) } })
    }
    scene.remove(all)
    dispose(all)
    await fetch('/save', { method: 'POST', body: JSON.stringify(shots) })
    postMessage({ done: n + 1 })
  }
  postMessage({ done: to, ready: true })
}
