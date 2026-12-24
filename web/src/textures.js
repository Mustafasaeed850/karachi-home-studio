// Patterns as textures. A few workers draw them in the background, so the page never waits: a surface starts in the average
// colour of its pattern (tones.json) and gets its detail a moment later.
import * as THREE from 'three'
import { PAPERS, PATTERNS, SHARP, SURFACE, WHITE, draw, skyColour } from './patterns.js'
import TONES from './tones.json'

const idle = []
const queue = []
let started = false

function next() {
  while (idle.length && queue.length) {
    const worker = idle.pop()
    const { what, done } = queue.shift()
    worker.onmessage = ({ data }) => {
      idle.push(worker)
      next()
      done(data)
    }
    worker.postMessage(what)
  }
}
function paint(kind, args) {
  if (!started && typeof Worker !== 'undefined') {
    const count = Math.min(Math.max((navigator.hardwareConcurrency ?? 4) - 2, 1), 5)
    for (let i = 0; i < count; i++) idle.push(new Worker(new URL('./painter.js', import.meta.url), { type: 'module' }))
  }
  started = true
  const job = new Promise((done) => {
    queue.push({ what: { kind, args }, done })
    next()
  })
  busy = Promise.all([busy, job])
  return job
}
let busy = null
export const drawn = () => busy // when every surface so far has its detail

let changed = () => {}
export const onTexture = (tell) => { changed = tell } // called when a surface has got its detail

const plain = (r, g, b) => new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1)
const hexed = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
function detail(map, image) {
  map.dispose() // the size of a texture can't change
  map.image = image
  map.isDataTexture = false
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
}

const textures = {}
const patient = typeof document === 'undefined' && typeof OffscreenCanvas !== 'undefined' // the photographer works in the background already
const roomy = typeof matchMedia === 'undefined' || matchMedia('(min-width: 821px)').matches // phones get smaller pictures
// `whole` gives a stone as one slab, mirrored at its edges the way matching slabs are laid
export function texture(name, whole = false) {
  const key = whole ? `${name} slab` : name
  if (textures[key]) return textures[key]
  const maps = {}
  if (patient) {
    const { canvas, bumps } = draw(name, whole, 512)
    maps.map = new THREE.CanvasTexture(canvas)
    if (bumps) maps.normalMap = new THREE.CanvasTexture(bumps)
  } else {
    maps.map = plain(...hexed(TONES[key] ?? '#cccccc'))
    if (SURFACE[name]) maps.normalMap = plain(128, 128, 255)
  }
  maps.map.colorSpace = THREE.SRGBColorSpace
  for (const map of Object.values(maps)) {
    map.wrapS = map.wrapT = whole ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping
    map.repeat.setScalar(1 / PATTERNS[name][0])
    if (name === 'herringbone' || name === 'pavers') map.rotation = Math.PI / 4
    map.anisotropy = 8
    map.needsUpdate = true
  }
  if (!patient) paint('draw', [name, whole, roomy && SHARP.includes(name) ? 1024 : 512]).then((images) => {
    Object.values(maps).forEach((map, i) => detail(map, images[i]))
    changed()
  })
  return (textures[key] = maps)
}

// Starts as a plain fade from the horizon up. `ready` is called when it has its clouds.
export function skyTexture(ready) {
  const rows = 64
  const data = new Uint8Array(rows * 4)
  for (let y = 0; y < rows; y++) data.set([...skyColour(Math.sin(((y + 0.5) / rows - 0.5) * Math.PI)), 255], y * 4)
  const map = new THREE.DataTexture(data, 1, rows)
  map.colorSpace = THREE.SRGBColorSpace
  map.mapping = THREE.EquirectangularReflectionMapping
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  paint('sky', [2048, 1024]).then(([image]) => {
    detail(map, image)
    ready()
  })
  return map
}

// Light walls take a motif in the accent colour, dark walls take a pale one.
export const paperInk = (wall, accent) => {
  const [towards, amount] = new THREE.Color(wall).getHSL({}).l > 0.6 ? [accent, 0.42] : ['#fff6e2', 0.42]
  return new THREE.Color(wall).lerp(new THREE.Color(towards), amount)
}

// The address of a small picture of a pattern for the buttons, once it is drawn
const small = {}
export function swatch(name, wall = '#EDE6DA', accent = '#8A5F3C', whole = false) {
  const key = PAPERS.includes(name) ? name + wall + accent : WHITE.includes(name) ? name + wall : name + whole
  return (small[key] ??= paint('swatch', [name, whole, wall, `#${paperInk(wall, accent).getHexString()}`]).then((blob) => URL.createObjectURL(blob)))
}
