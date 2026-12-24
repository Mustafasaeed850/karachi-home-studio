// Runs the 3D view: the outside, the open floor plan seen from above, and walking through the rooms.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { makeMaterials } from './materials.js'
import { CUT, SLAB, dispose, numbersOf, thingOf } from './parts.js'
import { piecesOf } from './pieces.js'
import { FAR, averager, drawNumbers } from './picture.js'
import { USUAL, lightAt, litWindows, skyDome, sunAt } from './sunlight.js'
import { onTexture, skyTexture } from './textures.js'
import { boundsOf, fit, sideOf } from './views.js'
import { walkMap } from './walking.js'

const EYE = 5.3
const PACE = 8 // feet walked in a second
const DOUBLE = 260 // milliseconds in which a second tap counts as a double tap
const still = matchMedia('(prefers-reduced-motion: reduce)')
const ease = (t) => 1 - (1 - t) ** 3
const clamp = THREE.MathUtils.clamp

// Evenly spread points, so the soft light settles quickly
const spread = (n) => [(n * 0.7548776662) % 1, (n * 0.569840291) % 1, (n * 0.8191725134) % 1]

// What each kind of room is about. The first view of a room should have it in the picture.
const MAIN = {
  lounge: ['tv_wall', 'sofa', 'stairs'], drawing: ['sofa'], dining: ['table'], bedroom: ['bed', 'wardrobe'], kitchen: ['cabinets', 'worktop', 'oven'], bathroom: ['tub', 'shower', 'vanity', 'toilet'],
}

// `onRoom(id)` when you walk into another room, `onPick({ thing, room })` when something is tapped, `nameOf({ thing, room })` for the tag next to the pointer
export function startStage(holder, { onRoom, onPick, nameOf }) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.NeutralToneMapping // keeps paint the colour that was picked
  const canvas = renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', '3D view. Drag to look around. Inside, use the arrow keys to walk.')
  const tag = document.createElement('div')
  tag.className = 'pointer-tag'
  tag.hidden = true
  holder.append(canvas, tag)

  const scene = new THREE.Scene()
  const words = new THREE.Scene() // drawn last, on top
  const [house, land, writing] = [new THREE.Group(), new THREE.Group(), new THREE.Group()]
  scene.add(house, land)
  words.add(writing)
  const surroundings = new THREE.PMREMGenerator(renderer)
  scene.background = skyTexture(() => { if (design) setSun() })
  const [sky, sheet] = [scene.background, new THREE.Color('#e8eeee')] // the floor plan is drawn on a plain sheet
  scene.fog = new THREE.Fog('#eee8dc', 130, 420)
  let outdoors = surroundings.fromEquirectangular(scene.background)
  let indoors = null // what the current room reflects
  const { dome, alone, set: colourSky } = skyDome(sky)
  scene.add(dome)

  const ambient = new THREE.HemisphereLight('#e6eef4', '#cfc3ae', 1)
  const caster = (light, size) => {
    light.castShadow = true
    light.shadow.mapSize.set(size, size)
    light.shadow.normalBias = 0.05
    light.shadow.bias = -0.0006
    return light
  }
  const sun = caster(new THREE.DirectionalLight('#ffffff', 4), 2048)
  const heaven = caster(new THREE.DirectionalLight('#ffffff', 0), 1024)
  const lamp = caster(new THREE.SpotLight('#fff1df', 0, 60, 1.35, 1, 1), 1024)
  const fill = new THREE.PointLight('#fff3e4', 0, 60, 1)
  lamp.shadow.camera.near = 0.3
  scene.add(ambient, sun, heaven, lamp, lamp.target, fill)
  const picture = averager(renderer)
  const small = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) // for trying out places to stand

  const camera = new THREE.PerspectiveCamera(38, 1, 0.15, 900)
  const orbit = new OrbitControls(camera, canvas)
  orbit.enableDamping = !still.matches
  orbit.dampingFactor = 0.12
  orbit.maxPolarAngle = Math.PI / 2 - 0.03
  orbit.minDistance = 10
  orbit.maxDistance = 330
  orbit.addEventListener('change', () => { redraw = true })

  const materials = makeMaterials()
  onTexture(() => { redraw = true })
  const built = new Map() // name of a piece → { key, floor, stairs, groups }
  const waiting = new Map() // pieces still to be built
  const maps = new Map() // where you can walk, by floor
  let design = null
  let view = { mode: 'outside', floor: 0, room: null }
  let shape = ''
  let framed = '' // the shape the camera was moved for
  let glide = null
  let rise = 0
  let redraw = true
  let relight = true // shadows need working out again
  let repaint = false // only the outline has changed
  let samples = 0
  let most = 64 // samples for a finished picture, fewer on slow devices
  let pace = 16 // milliseconds between pictures while things move
  let idle = 0
  let cover = { left: 0, right: 0, top: 0, bottom: 0 } // how much the panels and buttons cover, in pixels
  let shift = [0, 0] // moves the picture, so that its middle is in the middle of the free part
  let slide = null // while it moves there
  let asked = 0 // the last time you asked to go somewhere
  let time = null // { hour, season }: where you put the sun
  let light = USUAL
  let tryingOut = false
  const look = { yaw: 0, pitch: 0 }
  const keys = new Set()

  const roomById = (id) => design.layout.rooms.find((r) => r.id === id)
  const toScene = (x, y, z) => new THREE.Vector3(x - design.layout.plot.width / 2, y, design.layout.plot.depth / 2 - z)
  const toLayout = (v) => [v.x + design.layout.plot.width / 2, design.layout.plot.depth / 2 - v.z]
  const onRoof = () => view.floor === design.layout.floors.length
  const groupsOf = (role) => [...built.values()].flatMap((piece) => piece.groups[role] ?? [])

  // ---- building ----

  const PLACE = { outside: house, shell: house, things: house, ceiling: house, tops: house, dimNames: writing, names: writing } // the rest goes on the land

  function remove(name) {
    const piece = built.get(name)
    if (!piece) return
    for (const group of Object.values(piece.groups)) {
      group.removeFromParent()
      dispose(group)
    }
    built.delete(name)
  }

  function build(name) {
    const piece = waiting.get(name)
    waiting.delete(name)
    remove(name)
    const groups = piece.build()
    for (const [role, group] of Object.entries(groups)) {
      group.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix() })
      ;(PLACE[role] ?? land).add(group)
    }
    built.set(name, { ...piece, groups })
    if (piece.floor !== undefined) maps.delete(piece.floor)
    if (name === 'outside') maps.delete(design.layout.floors.length)
    arrange()
  }

  // Build everything on a floor now, instead of one piece in each frame
  const settle = (floor) => { for (const [name, piece] of waiting) if (piece.floor === floor || (floor === design.layout.floors.length && name === 'outside')) build(name) }

  function mapOf(floor) {
    if (!maps.has(floor)) {
      const { roof_terrace: roof, floors } = design.layout
      const groups = [...built.values()].filter((p) => p.floor === floor).flatMap((p) => [p.groups.things, p.groups.shell].filter(Boolean))
      maps.set(floor, walkMap(design.layout, floor, floor === floors.length && roof ? groupsOf('outside') : groups))
    }
    return maps.get(floor)
  }

  // ---- what is visible ----

  function arrange() {
    const { mode, floor } = view
    const plan = mode === 'plan' && !onRoof()
    const shown = {
      outside: !plan, street: !plan, across: mode === 'walk', yards: true, dims: mode === 'outside', dimNames: mode === 'outside', shell: true, things: true, ceiling: !plan, tops: plan, names: mode === 'plan',
    }
    for (const piece of built.values()) {
      // While walking, the other floors can only be seen past the stairs
      const near = piece.floor === undefined || mode === 'outside' || piece.floor === floor || (mode === 'walk' && piece.stairs && Math.abs(piece.floor - floor) === 1)
      for (const [role, group] of Object.entries(piece.groups)) group.visible = Boolean(near && shown[role])
    }
    scene.background = plan ? sheet : sky
    dome.visible = Boolean(time) && !plan
    // In the plan view, cut the walls off at chest height
    renderer.clippingPlanes = plan ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), design.layout.floors[floor].y + CUT)] : []
    relight = redraw = true
  }

  function turnTo(mode) {
    orbit.enabled = mode !== 'walk'
    camera.fov = mode === 'walk' ? (freeAspect() < 1 ? 78 : 64) : 38
    camera.updateProjectionMatrix()
  }

  // The light, the sky and the lamps for the time of day
  function setSun() {
    light = time ? lightAt(sunAt(time, design.spec.facing)) : USUAL
    dome.visible = Boolean(time) && scene.background === sky
    if (time) colourSky(light)
    scene.fog.color.copy(light.low)
    // While you move the sun, what glass and floors reflect follows four times a second. It takes longer than the rest.
    clearTimeout(later)
    const wait = time ? reflected + 250 - performance.now() : 0
    if (wait > 0) {
      later = setTimeout(reflectSky, wait)
      basicLight()
      relight = redraw = true
    } else reflectSky()
  }
  let later = 0
  let reflected = 0
  function reflectSky() {
    outdoors.dispose()
    outdoors = time ? surroundings.fromScene(alone, 0, 0.1, 10) : surroundings.fromEquirectangular(sky)
    lightRoom()
    reflected = performance.now()
  }
  // By day the lamps in a room are dimmed and the sun is stronger, so that you see the daylight come in.
  const dimmed = () => (time ? 0.36 + 0.64 * light.lamps : 1)

  // In the evening the windows glow, here and in the houses around. From inside they stay dark.
  let evening = null
  function lightWindows() {
    const look = materials.outside(design.spec)
    if (!evening && !light.lamps) return
    if (!evening) {
      evening = litWindows()
      look.glass.emissive.set('#ffbd70')
      for (const walls of [look.city0, look.city1, look.city2]) Object.assign(walls, { emissiveMap: evening, needsUpdate: true }).emissive.set('#ffffff')
    }
    look.glass.emissiveIntensity = view.mode === 'walk' ? 0 : light.lamps * 1.3
    for (const walls of [look.city0, look.city1, look.city2]) walls.emissiveIntensity = light.lamps * 0.8
  }

  // The part of the ceiling the room light comes from
  let glowing = null

  function lightRoom() {
    const room = view.mode === 'walk' && roomById(view.room)
    glowing = null
    if (room) {
      const { y, height } = design.layout.floors[room.floor]
      const from = room.stairs?.side === 'left' ? room.stairs.width : 0
      const width = room.width - (room.stairs?.width ?? 0)
      glowing = { x: room.x + from, z: room.z, width, depth: room.depth, y, top: y + height - SLAB - 1.1 }
      fill.position.copy(toScene(glowing.x + width / 2, y + 5.5, room.z + room.depth / 2))
    } else {
      // A lamp at the front door
      const door = design.layout.openings.find((o) => o.floor === 0 && o.face === 'front' && o.kind.endsWith('door'))
      if (door) fill.position.copy(toScene(door.u + door.width / 2, 8.5, door.at - 3.5))
    }
    lightWindows()
    if (room) reflectRoom()
    scene.environment = room ? indoors.texture : outdoors.texture
    renderer.toneMappingExposure = room ? 1.15 + 0.7 * (1 - dimmed()) : light.exposure
    basicLight()
    relight = redraw = true
  }

  // Photograph the room from its middle, so floors, taps and glass reflect what is really there
  function reflectRoom() {
    basicLight()
    scene.environment = outdoors.texture
    scene.environmentIntensity = 0.2
    renderer.shadowMap.needsUpdate = true
    const next = surroundings.fromScene(scene, 0.01, 0.2, 400, { position: fill.position })
    indoors?.dispose()
    indoors = next
  }

  // One steady set of lights, for while things move
  function basicLight() {
    const room = Boolean(glowing)
    scene.environmentIntensity = room ? 0.42 : 0.5
    ambient.intensity = room ? (1.2 - 0.5 * dimmed()) * Math.max(light.much, 0.6) : view.mode === 'plan' ? 2 : 1.5 * light.much
    ambient.groundColor.set(room ? '#efe6d8' : '#cfc3ae') // the floor sends light back to the ceiling
    sun.position.copy(light.from)
    sun.color.copy(light.sun)
    sun.intensity = light.strength * (room ? 1 + 4 * (1 - dimmed()) : 1)
    heaven.color.copy(light.soft)
    heaven.intensity = 0
    fill.intensity = room ? (1.9 + Math.min(glowing.width * glowing.depth * 0.005, 2.5)) * dimmed() : light.lamps * 16
    aimLamp(0.5, 0.5)
  }

  function aimLamp(u, v) {
    lamp.intensity = glowing ? (25 + Math.min(glowing.width * glowing.depth * 0.05, 26)) * dimmed() : light.lamps * 40
    const at = (t, size) => 0.7 + t * (size - 1.4)
    // Outside it stands for the street lamps.
    if (!glowing) lamp.position.copy(toScene(design.layout.plot.width / 2 + u, 21, -9 + v))
    else lamp.position.copy(toScene(glowing.x + at(u, glowing.width), glowing.top, glowing.z + at(v, glowing.depth)))
    lamp.target.position.copy(lamp.position).setY(glowing?.y ?? 0)
    lamp.target.updateMatrixWorld()
  }

  // One more picture with the lights moved a little
  function refine() {
    samples += 1
    const [a, b, c] = spread(samples)
    const turn = b * Math.PI * 2
    const drift = Math.sqrt(a) * 2.6
    sun.position.copy(light.from).add(new THREE.Vector3(Math.cos(turn), Math.sin(turn), Math.cos(turn)).multiplyScalar(drift))
    const [low, spin] = [Math.sqrt(b), c * Math.PI * 2]
    heaven.position.set(low * Math.cos(spin), Math.sqrt(1 - b) + 0.08, low * Math.sin(spin)).multiplyScalar(110)
    heaven.intensity = view.mode === 'plan' ? 2.5 : 2.1 * light.much * (glowing ? 1 + 1.6 * (1 - dimmed()) : 1)
    ambient.intensity = glowing ? (1 - 0.5 * dimmed()) * Math.max(light.much, 0.6) : 0.35 * light.much
    aimLamp(a, c)
    renderer.shadowMap.needsUpdate = true
    nudge(a - 0.5, b - 0.5)
    renderer.setRenderTarget(picture.single)
    renderer.clear()
    renderer.render(scene, camera)
    nudge()
    picture.add(samples)
    present()
  }

  function quick() {
    samples = idle = 0
    nudge()
    basicLight()
    if (relight) renderer.shadowMap.needsUpdate = true
    relight = false
    if (view.mode === 'outside') {
      // Plot sizes would hang in the way when you look at something from close by. From far away they grow, to stay readable.
      const far = camera.position.distanceTo(orbit.target)
      for (const group of [...groupsOf('dims'), ...groupsOf('dimNames')]) group.visible = far > 62
      const { floors } = design.layout
      const [ground, top] = [floors[0], floors.at(-1)]
      const solid = boxOf(ground.x, 0, ground.z, ground.width, top.y + top.height, ground.depth)
      for (const name of groupsOf('dimNames').flatMap((group) => group.children)) {
        name.scale.copy(name.userData.size).multiplyScalar(Math.max(1, (far * 21) / (camera.projectionMatrix.elements[5] * holder.clientHeight)))
        name.updateMatrix()
        // Behind the house, a tag would show through it. From high above, both belong to the plan.
        const at = name.getWorldPosition(new THREE.Vector3())
        const sight = new THREE.Ray(camera.position, at.clone().sub(camera.position).normalize())
        const hit = sight.intersectBox(solid, new THREE.Vector3())
        name.visible = !hit || sight.direction.y < -0.9 || hit.distanceTo(camera.position) > at.distanceTo(camera.position)
      }
    }
    renderer.setRenderTarget(picture.live)
    renderer.clear()
    renderer.render(scene, camera)
    fresh = false
    present()
  }

  // Put the picture on the screen, with names and the outline of what you point at
  function present() {
    renderer.setRenderTarget(null)
    renderer.clear()
    picture.draw(samples)
    renderer.render(words, camera)
    const strength = glow.number ? (glow.until ? clamp((glow.until - performance.now()) / 700, 0, 1) : 1) : 0
    if (strength) {
      numbersNow()
      picture.outline(glow.number, strength)
    }
  }

  // ---- what is under the pointer ----

  let fresh = false // the numbers belong to the picture on the screen
  let glow = { number: 0, until: 0 }
  const pixel = new Uint8Array(4)

  function numbersNow() {
    if (!fresh) things(picture.things)
    fresh = true
  }
  // The sky isn't a thing you can point at.
  function things(to) {
    const shown = dome.visible
    dome.visible = false
    drawNumbers(renderer, scene, camera, to)
    dome.visible = shown
  }

  // Returns { thing, room, number, point } for a place on the screen
  function at({ clientX, clientY }) {
    const box = canvas.getBoundingClientRect()
    const [u, v] = [(clientX - box.left) / box.width, (clientY - box.top) / box.height]
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return null
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera)
    if (view.mode === 'plan' && !onRoof()) {
      const point = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -design.layout.floors[view.floor].y), new THREE.Vector3())
      const room = point && roomAt(...toLayout(point))
      return room ? { thing: 'room', room: room.id, number: 0 } : null
    }
    numbersNow()
    const { width, height } = picture.things
    renderer.readRenderTargetPixels(picture.things, Math.floor(u * width), Math.floor((1 - v) * height), 1, 1, pixel)
    const number = pixel[0] + pixel[1] * 256
    const found = thingOf(number)
    if (!found) return null
    let point = ray.ray.at((pixel[2] / 255) * FAR, new THREE.Vector3())
    if (found.thing === 'floor' || found.thing === 'terrace') {
      const { floors, roof_terrace: roof } = design.layout
      point = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(onRoof() ? roof.y : floors[view.floor].y)), new THREE.Vector3()) ?? point
    }
    return { ...found, number, point }
  }

  const roomAt = (x, z) => design.layout.rooms.find((r) => r.floor === view.floor && x > r.x && x < r.x + r.width && z > r.z && z < r.z + r.depth)

  function outline(number, fades) {
    if (glow.number === number && !fades) return
    glow = { number, until: fades ? performance.now() + 1500 : 0 }
    repaint = true
  }

  // A tag beside the mouse says what it points at
  let hover = null
  function point() {
    const found = at(hover)
    const text = found && nameOf(found)
    tag.hidden = !text
    canvas.style.cursor = text ? 'pointer' : ''
    if (!glow.until) outline(text ? found.number : 0)
    if (text) {
      const box = holder.getBoundingClientRect()
      tag.textContent = text
      tag.style.translate = `${Math.min(hover.clientX - box.left + 16, box.width - tag.offsetWidth - 8)}px ${Math.max(hover.clientY - box.top - 34, 6)}px`
    }
    hover = null
  }
  function leave() {
    hover = null
    tag.hidden = true
    if (!glow.until) outline(0)
  }

  // An open door right in front of you would block the view, so it steps aside.
  function doorsNear() {
    const here = new THREE.Vector3()
    for (const [name, piece] of built) {
      if (!name.startsWith('doors')) continue
      piece.groups.shell.traverse((o) => {
        if (!o.userData.leaf) return
        o.getWorldPosition(here)
        const visible = view.mode !== 'walk' || here.distanceTo(camera.position) > 5
        if (o.visible === visible) return
        o.visible = visible
        relight = true
      })
    }
  }

  // ---- moving the camera ----

  function fly({ position, target }) {
    const from = { position: camera.position.clone(), target: orbit.target.clone() }
    if (still.matches || document.hidden) {
      camera.position.copy(position)
      orbit.target.copy(target)
      orbit.update()
      redraw = true
      return
    }
    glide = { start: performance.now(), time: 900, step(t) {
      camera.position.lerpVectors(from.position, position, t)
      orbit.target.lerpVectors(from.target, target, t)
      camera.lookAt(orbit.target)
    } }
  }

  // The shares of the width and height that nothing covers
  const free = () => [Math.max(holder.clientWidth - cover.left - cover.right, 240) / holder.clientWidth, Math.max(holder.clientHeight - cover.top - cover.bottom, 160) / holder.clientHeight]
  const freeAspect = () => (camera.aspect * free()[0]) / free()[1]
  // Moves the picture into the free part, and by less than a pixel for smooth edges
  function nudge(dx = 0, dy = 0) {
    const { width, height } = picture.single
    const [x, y] = shift.map((by) => by * renderer.getPixelRatio())
    camera.setViewOffset(width, height, dx - x, dy - y, width, height)
  }
  const boxOf = (x, y, z, w, h, d) => new THREE.Box3(toScene(x, y, z + d), toScene(x + w, y + h, z))

  const ANGLES = { corner: [0.6, 0.36], front: [0, 0.13], back: [Math.PI - 0.55, 0.45], top: [0, 1.5] }

  function frame(angle = 'corner') {
    const { plot, floors } = design.layout
    const top = floors.at(-1)
    if (view.mode === 'plan') {
      const f = floors[Math.min(view.floor, floors.length - 1)]
      // Some space at the front for the buttons below
      fly(fit(camera, boxOf(f.x, onRoof() ? f.y + f.height : f.y, f.z - f.depth * 0.14, f.width, 1, f.depth * 1.18), 0.16, 1.12, free()))
    } else fly(fit(camera, boxOf(0, 0, 0, plot.width, top.y + top.height + 3, plot.depth), ...ANGLES[angle], free(), { top: 1.04, front: 1.12 }[angle] ?? 0.93))
  }

  function face(yaw = look.yaw, pitch = look.pitch) {
    look.yaw = yaw
    look.pitch = clamp(pitch, -1.35, 1.35)
    camera.rotation.set(look.pitch, look.yaw, 0, 'YXZ')
    redraw = true
  }
  const lookAt = (eye, target) => {
    const way = target.clone().sub(eye)
    return [Math.atan2(-way.x, -way.z), Math.atan2(way.y, Math.hypot(way.x, way.z))]
  }

  // The doorways of a room. From there it looks the way it does when you come in.
  const doorways = (room) => design.layout.doors.filter((d) => d.rooms.includes(room.id)).map((d) => {
    const [cx, cz] = [Math.sign(room.x + room.width / 2 - d.x), Math.sign(room.z + room.depth / 2 - d.z)]
    return d.axis === 'x' ? [d.x, d.z + cz * 0.8] : [d.x + cx * 0.8, d.z]
  })

  // Try out places to stand with tiny pictures of what they see, and keep the one that shows the room best.
  // With a `thing`, the one that shows that best.
  function bestView(room, thing) {
    const { floors, roof_terrace: roof } = design.layout
    const area = room ?? roof
    const y = room ? floors[room.floor].y : roof.y
    const ways = mapOf(view.floor)
    const wanted = new Set(thing ? numbersOf(thing, room?.id) : (MAIN[room?.type] ?? []).flatMap((name) => numbersOf(name, room.id)))
    const aim = thing && wanted.size ? boundsOf([...groupsOf('shell'), ...groupsOf('things'), ...groupsOf('ceiling'), ...groupsOf('outside')], [...wanted]) : null
    const middle = toScene(area.x + area.width / 2, y + 3.9, area.z + area.depth / 2)
    const spots = [...ways.spots(area, thing ? 14 : 10), ...(room ? doorways(room) : [])]
    if (!spots.length) spots.push([area.x + area.width / 2, area.z + area.depth / 2])
    const tries = spots.flatMap(([x, z]) => {
      const eye = toScene(x, y + EYE, z)
      if (aim && !aim.isEmpty()) return [[eye, ...lookAt(eye, aim.getCenter(new THREE.Vector3()))]]
      const [yaw, pitch] = lookAt(eye, middle)
      return [-0.32, 0, 0.32].map((turn) => [eye, yaw + turn, clamp(pitch, -0.2, 0)])
    })

    // They show what the free part of the picture would show.
    const { aspect } = camera
    const seen = freeAspect()
    camera.clearViewOffset()
    camera.aspect = seen
    camera.updateProjectionMatrix()
    const [w, columns] = [36, 6]
    const h = Math.round(w / camera.aspect)
    small.setSize(w * columns, h * Math.ceil(tries.length / columns))
    small.scissorTest = true
    land.visible = false
    tries.forEach(([eye, yaw, pitch], i) => {
      camera.position.copy(eye)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      camera.updateMatrixWorld()
      doorsNear()
      const corner = [(i % columns) * w, Math.floor(i / columns) * h, w, h]
      small.viewport.set(...corner)
      small.scissor.set(...corner)
      things(small)
    })
    land.visible = true
    camera.aspect = aspect
    nudge()
    const all = new Uint8Array(small.width * small.height * 4)
    renderer.readRenderTargetPixels(small, 0, 0, small.width, small.height, all)

    let best = null
    tries.forEach((choice, i) => {
      let [open, close, walls, seen] = [0, 0, 0, 0]
      const count = new Map()
      for (let py = 0; py < h; py++) {
        for (let px = 0; px < w; px++) {
          const k = ((Math.floor(i / columns) * h + py) * small.width + (i % columns) * w + px) * 4
          const [number, far] = [all[k] + all[k + 1] * 256, (all[k + 2] / 255) * FAR]
          const what = thingOf(number)
          open += Math.min(far, 22) / 22
          if ((far < 2.8 && what?.thing !== 'floor') || (far < 9 && what?.thing === 'door')) close += 1
          if (what?.thing === 'wall' || what?.thing === 'ceiling') walls += 1
          if (wanted.has(number)) seen += 1
          count.set(number, (count.get(number) ?? 0) + 1)
        }
      }
      const each = w * h
      const things = [...count].filter(([number, n]) => number && n > each * 0.012).length
      const mains = [...wanted].filter((number) => (count.get(number) ?? 0) > each * 0.02).length
      const score = open / each - (close / each) * 1.6 - (walls / each) * 0.35 + things * 0.03 + (thing ? Math.min(seen / each / 0.16, 1) * 2 : mains * 0.18 + Math.min(seen / each / 0.3, 1) * 0.5)
      if (!best || score > best.score) best = { score, choice }
    })
    return best.choice
  }

  function enter(room, thing) {
    settle(view.floor)
    const [eye, yaw, pitch] = bestView(room, thing)
    camera.position.copy(eye)
    glide = null
    face(yaw, pitch)
    camera.updateMatrixWorld()
    doorsNear()
    lightRoom()
  }

  // Can you stand here?
  function step(dx, dz) {
    const ways = mapOf(view.floor)
    const [x, z] = toLayout(camera.position)
    // Someone standing in the middle of something may always walk out of it.
    const can = (a, b) => (ways.can(x, z) ? ways.can(a, b) : ways.floor(a, b))
    const [nx, nz] = [can(x + dx, z) ? x + dx : x, can(can(x + dx, z) ? x + dx : x, z + dz) ? z + dz : z]
    if (nx === x && nz === z) return false
    moveTo(nx, nz)
    return true
  }

  function moveTo(x, z) {
    const to = toScene(x, camera.position.y, z)
    camera.position.copy(to)
    const now = roomAt(x, z)
    if (now && now.id !== view.room) {
      view = { ...view, room: now.id }
      lightRoom()
      onRoom(now.id)
    }
    doorsNear()
    redraw = true
  }

  // Walk around the furniture to a place on this floor
  function walkTo(x, z) {
    const from = toLayout(camera.position)
    const way = mapOf(view.floor).path(from, [x, z]) ?? [from, [x, z]]
    const lengths = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1]))
    const total = lengths.reduce((a, b) => a + b, 0)
    if (total < 0.2) return
    const place = (far) => {
      let i = 0
      while (i < lengths.length - 1 && far > lengths[i]) far -= lengths[i++]
      const t = Math.min(far / (lengths[i] || 1), 1)
      return { at: [way[i][0] + (way[i + 1][0] - way[i][0]) * t, way[i][1] + (way[i + 1][1] - way[i][1]) * t], ahead: Math.atan2(way[i][0] - way[i + 1][0], way[i + 1][1] - way[i][1]) }
    }
    let last = 0
    glide = { start: performance.now(), time: still.matches || document.hidden ? 1 : 300 + (total / PACE) * 1000, even: true, step(t) {
      // Set off and stop gently
      const { at: [px, pz], ahead } = place(total * (t * t * (3 - 2 * t) * 0.5 + t * 0.5))
      moveTo(px, pz)
      const turn = Math.atan2(Math.sin(ahead - look.yaw), Math.cos(ahead - look.yaw))
      face(look.yaw + turn * Math.min((t - last) * (total / PACE + 0.3) * 3.2, 1), look.pitch * (1 - Math.min((t - last) * 2, 1)))
      last = t
    } }
  }

  // ---- mouse, touch and keyboard ----

  let press = null
  let tapped = null // a first tap that may become a double tap
  const down = (e) => {
    press = { x: e.clientX, y: e.clientY, far: 0, id: e.pointerId }
    if (view.mode === 'walk') canvas.setPointerCapture(e.pointerId)
    if (view.mode !== 'walk') glide = null
  }
  const move = (e) => {
    if (!press) {
      if (e.pointerType === 'mouse' && design) hover = { clientX: e.clientX, clientY: e.clientY }
      return
    }
    if (e.pointerId !== press.id) return
    const [dx, dy] = [e.clientX - press.x, e.clientY - press.y]
    press = { ...press, x: e.clientX, y: e.clientY, far: press.far + Math.abs(dx) + Math.abs(dy) }
    if (press.far > 6) leave()
    if (view.mode !== 'walk') return
    if (press.far > 6) glide = null
    face(look.yaw + dx * 0.0042, look.pitch + dy * 0.0042)
  }
  const up = (e) => {
    const click = press && press.id === e.pointerId && press.far < 7
    press = null
    if (!click || !design) return
    const found = at(e)
    const twice = tapped && performance.now() - tapped.time < DOUBLE && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 26
    clearTimeout(tapped?.timer)
    tapped = twice ? null : { time: performance.now(), x: e.clientX, y: e.clientY }
    if (!found) return
    const walkable = view.mode === 'walk' && found.point && (found.thing === 'floor' || (onRoof() && found.thing === 'terrace'))
    if (twice) {
      if (walkable) walkTo(...toLayout(found.point))
      else if (view.mode === 'walk' && found.thing === 'stairs') climb()
      return
    }
    const choose = () => {
      if (found.number) outline(found.number, true)
      onPick({ thing: found.thing, room: found.room ?? (view.mode === 'walk' ? view.room : null) })
    }
    // Wait a moment on floors and stairs, where a second tap means walking
    if (walkable || (view.mode === 'walk' && found.thing === 'stairs')) tapped.timer = setTimeout(choose, DOUBLE)
    else choose()
  }

  // Go to the next floor up, or down from the last one
  // Goes from one view to another. `thing` is what to look at, such as the fan in this room or the solar panels. `time` is
  // when you asked for it, so that a change to the design doesn't move you there again.
  function travel(before, { mode, floor, room, thing, time }, changed = false) {
    const going = time !== asked
    const target = going ? thing : null
    asked = time
    const moved = before.mode !== mode || before.floor !== floor
    leave()
    if (before.mode !== mode) turnTo(mode)
    arrange()
    if (mode === 'walk') {
      if (moved || changed || before.room !== room || target) {
        enter(roomById(room), target)
        if (!still.matches) canvas.animate([{ opacity: 0.25 }, { opacity: 1 }], 320)
      }
      if (going && !target) canvas.focus({ preventScroll: true })
    } else {
      if (moved) lightRoom()
      const box = target ? boundsOf([...groupsOf('outside'), ...groupsOf('yards')], numbersOf(target)) : new THREE.Box3()
      if (!box.isEmpty()) {
        const [turn, up, around] = sideOf(target)
        fly(fit(camera, box, turn, up, free(), around))
      } else if (moved || changed || target) frame()
    }
    const [number] = target ? numbersOf(target, mode === 'walk' ? room : undefined) : []
    if (number) outline(number, true)
  }

  function climb() {
    const { floors, rooms, roof_terrace: roof } = design.layout
    const last = floors.length - (roof ? 0 : 1)
    const floor = view.floor < last ? view.floor + 1 : view.floor - 1
    if (floor < 0) return
    onRoom(rooms.find((r) => r.floor === floor && r.stairs)?.id ?? null, floor)
  }

  const KEYS = { ArrowUp: 'f', w: 'f', W: 'f', ArrowDown: 'b', s: 'b', S: 'b', ArrowLeft: 'l', ArrowRight: 'r', a: 'sl', A: 'sl', d: 'sr', D: 'sr' }
  const keydown = (e) => {
    if (view.mode !== 'walk' || !KEYS[e.key]) return
    e.preventDefault()
    glide = null
    keys.add(KEYS[e.key])
  }
  const keyup = (e) => keys.delete(KEYS[e.key])
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', () => { press = null })
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('keydown', keydown)
  canvas.addEventListener('keyup', keyup)
  canvas.addEventListener('blur', () => keys.clear())

  // ---- the loop: only draws when something changed ----

  let last = 0
  let spent = 0
  let moving = false // the picture before this one was a quick one too

  // Slow devices get a coarser picture while things move. The finished one is always sharp.
  function sharpness(time) {
    pace += (Math.min(time, 200) - pace) * 0.15
    const { scale } = picture
    if (pace > 36 && scale > 0.5) picture.scale = scale - 0.25
    else if (pace < 15 && scale < 1) picture.scale = scale + 0.25
    else return
    pace = 24
  }
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.05)
    // A device that needs long for each sample gets fewer of them.
    if (samples && samples < 9) spent = samples === 1 ? 0 : spent + now - last
    if (samples === 8) most = spent > 420 ? 24 : 64
    if (redraw && moving) sharpness(now - last)
    last = now
    if (!design) return
    if (waiting.size && !rise) {
      build(waiting.keys().next().value)
      if (!waiting.size) finished()
    }
    if (glide) {
      const g = glide
      const t = Math.min((performance.now() - g.start) / g.time, 1)
      g.step(g.even ? t : ease(t))
      if (t === 1 && glide === g) glide = null
      redraw = true
    } else if (view.mode === 'walk' && keys.size) {
      const turn = (keys.has('l') ? 1 : 0) - (keys.has('r') ? 1 : 0)
      if (turn) face(look.yaw + turn * dt * 1.9)
      const ahead = ((keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0)) * dt * PACE
      const side = ((keys.has('sr') ? 1 : 0) - (keys.has('sl') ? 1 : 0)) * dt * 6
      if (ahead || side) step(-Math.sin(look.yaw) * ahead + Math.cos(look.yaw) * side, Math.cos(look.yaw) * ahead + Math.sin(look.yaw) * side)
    } else if (view.mode !== 'walk') orbit.update()
    if (rise) {
      const t = Math.min((now - rise) / 700, 1)
      house.scale.y = Math.max(ease(t), 0.02)
      if (t === 1) rise = 0
      relight = redraw = true
    }
    if (slide) {
      const t = Math.min((performance.now() - slide.start) / 350, 1)
      shift = slide.from.map((from, i) => from + (slide.to[i] - from) * ease(t))
      if (t === 1) slide = null
      redraw = true
    }
    if (glow.until) {
      if (performance.now() > glow.until) glow = { number: 0, until: 0 }
      repaint = true
    }
    moving = redraw
    if (redraw) quick()
    else if (hover && !press) point()
    else if (++idle > 5 && samples < most && !waiting.size) refine()
    else if (repaint) present()
    if (!redraw) repaint = glow.until > 0
    redraw = false
  })

  // Everything is built: check that you aren't standing inside a new piece of furniture, and let the room reflect its new look.
  function finished() {
    if (view.mode !== 'walk') return
    if (!tryingOut && !mapOf(view.floor).can(...toLayout(camera.position))) enter(roomById(view.room))
    else lightRoom()
  }

  const resize = () => {
    const { clientWidth, clientHeight } = holder
    if (!clientWidth || !clientHeight) return
    renderer.setSize(clientWidth, clientHeight)
    const size = renderer.getDrawingBufferSize(new THREE.Vector2())
    picture.setSize(size.x, size.y)
    camera.aspect = clientWidth / clientHeight
    turnTo(view.mode)
    redraw = true
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(holder)

  return {
    // The view comes along, because rooms can have other numbers in another design. In a `trial` the camera stays where it is.
    show(next, wanted, trial) {
      const { layout, spec } = next
      const [first, before, facing] = [!design, view, design?.spec.facing]
      design = next
      view = { mode: wanted.mode, floor: wanted.floor, room: wanted.room }
      const { width, depth } = layout.plot
      const top = layout.floors.at(-1)
      const nextShape = JSON.stringify([spec.area, spec.use, layout.plot, layout.floors, layout.rooms.length])
      const changed = nextShape !== shape
      shape = nextShape
      const reframe = !trial && nextShape !== framed
      if (!trial) framed = nextShape
      tryingOut = Boolean(trial)
      const list = piecesOf(layout, spec, materials.outside(spec), materials.room)
      const names = new Set(list.map((piece) => piece.name))
      for (const name of [...built.keys()]) if (!names.has(name)) remove(name)
      waiting.clear()
      // What you are looking at comes first.
      const soon = (piece) => (view.mode === 'outside' ? piece.floor === undefined : piece.name === view.room || piece.name === `doors ${view.floor}` ? 2 : piece.floor === view.floor)
      for (const piece of list.toSorted((a, b) => soon(b) - soon(a))) {
        if (built.get(piece.name)?.key === piece.key) continue
        if (changed) remove(piece.name) // rooms of the old shape would stick out of the new one
        waiting.set(piece.name, piece)
      }
      for (const group of [house, land, writing]) group.position.set(-width / 2, 0, depth / 2)
      const span = Math.max(width, depth, top.y + top.height) * 0.95 + 14
      for (const { shadow } of [sun, heaven]) {
        Object.assign(shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 300 })
        shadow.camera.updateProjectionMatrix()
      }
      maps.clear()
      // The new shape first, so that it can grow out of the ground
      const outside = view.mode === 'outside'
      const grow = changed && reframe && outside
      if (outside && (changed || wanted.time !== asked)) for (const name of ['outside', 'yards']) if (waiting.has(name)) build(name)
      travel(before, wanted, reframe)
      if (grow && !still.matches && !document.hidden) rise = performance.now()
      if (first || (time && facing !== spec.facing)) setSun()
    },
    setView(wanted) {
      const before = view
      view = { mode: wanted.mode, floor: wanted.floor, room: wanted.room }
      if (design) travel(before, wanted)
    },
    // `next` is { hour, season }, or null for the usual light.
    setTime(next) {
      time = next
      if (design) setSun()
    },
    setCover(next) {
      cover = next
      const to = [(cover.left - cover.right) / 2, (cover.top - cover.bottom) / 2]
      if (design && !still.matches && !document.hidden) slide = { from: shift, to, start: performance.now() }
      else shift = to
      redraw = true
    },
    frame,
    // Light something up, for as long as the pointer is on its name in the panel
    point(thing, room) {
      if (!glow.until) outline((thing && numbersOf(thing, room)[0]) || 0)
    },
    // Where you stand, for photos of this room with other choices
    eye() {
      if (!design || view.mode !== 'walk') return null
      const [x, z] = toLayout(camera.position)
      return { x, y: camera.position.y, z, yaw: look.yaw, pitch: look.pitch }
    },
    // The buttons on the screen: `way` is f, b, l or r
    walk(way, on) {
      glide = null
      if (on) keys.add(way)
      else keys.delete(way)
    },
    climb,
    get busy() { return waiting.size > 0 || Boolean(glide || rise) },
    stop() {
      renderer.setAnimationLoop(null)
      clearTimeout(tapped?.timer)
      clearTimeout(later)
      observer.disconnect()
      orbit.dispose()
      picture.dispose()
      small.dispose()
      surroundings.dispose()
      renderer.dispose()
      canvas.remove()
      tag.remove()
    },
  }
}
