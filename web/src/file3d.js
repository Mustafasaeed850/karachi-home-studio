// The house as one file: USDZ for the AR viewer of iPhones, GLB for other 3D programs
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { FOOT, TABLE, partsOf } from './ar.js'
import { makeMaterials } from './materials.js'
import { dispose } from './parts.js'
import { drawn } from './textures.js'

const KINDS = ['map', 'normalMap', 'emissiveMap']
const like = (texture, { wrapS, wrapT, colorSpace, flipY }) => Object.assign(texture, { wrapS, wrapT, colorSpace, flipY, needsUpdate: true })

// A wallpaper is a black and white motif that the page fills with two colours. A file needs the finished picture.
function filled(map, ground, ink) {
  const { width, height } = map.image
  const canvas = new OffscreenCanvas(width, height)
  const pen = canvas.getContext('2d')
  pen.drawImage(map.image, 0, 0)
  const picture = pen.getImageData(0, 0, width, height)
  const [from, to] = [ground, ink].map((colour) => { const { r, g, b } = colour.getRGB({}, THREE.SRGBColorSpace); return [r, g, b] })
  for (let i = 0; i < picture.data.length; i += 4) {
    const share = picture.data[i] / 255
    for (let c = 0; c < 3; c++) picture.data[i + c] = 255 * (from[c] + (to[c] - from[c]) * share)
  }
  pen.putImageData(picture, 0, 0)
  return like(new THREE.CanvasTexture(canvas), map)
}

// The same look with what files know: no own shaders, and no lights brighter than white. Viewers also differ in how they
// repeat and turn a pattern, so `lay` puts its size into the corners of the mesh instead.
function plain(material, pictures) {
  const { map, color, userData: { ink } } = material
  const shines = material.isMeshBasicMaterial
  const strength = Math.max(color.r, color.g, color.b, 1)
  const made = !shines ? material.clone() : new THREE.MeshStandardMaterial({
    color: '#000000', emissive: color.clone().multiplyScalar(1 / strength), emissiveIntensity: strength, emissiveMap: map, side: material.side, transparent: material.transparent, opacity: material.opacity,
  })
  if (ink) made.color.set('#ffffff')
  const lay = KINDS.map((kind) => made[kind]).find(Boolean)
  lay?.updateMatrix()
  for (const kind of KINDS.filter((kind) => made[kind])) {
    const old = made[kind]
    if (ink && kind === 'map') made.map = filled(old, color, ink)
    else {
      if (!pictures.has(old.source)) pictures.set(old.source, like(new THREE.Texture(old.image), old))
      made[kind] = pictures.get(old.source)
    }
    made[kind].userData.mimeType = material.alphaTest || material.transparent ? 'image/png' : 'image/jpeg'
  }
  return { material: made, lay: lay?.matrix }
}

// iPhones don't know colours that change from corner to corner, so those meshes are split by colour.
function byColour(mesh) {
  const { geometry, material } = mesh
  const shades = geometry.attributes.color
  if (!shades) return [mesh]
  const sorted = new Map()
  for (let i = 0; i < shades.count; i += 3) {
    const colour = [shades.getX(i), shades.getY(i), shades.getZ(i)]
    const key = colour.map((c) => Math.round(Math.sqrt(c) * 8)).join()
    if (!sorted.has(key)) sorted.set(key, { colour, corners: [] })
    sorted.get(key).corners.push(i, i + 1, i + 2)
  }
  return [...sorted.values()].map(({ colour, corners }) => {
    const part = new THREE.BufferGeometry()
    for (const [name, { array, itemSize }] of Object.entries(geometry.attributes)) {
      if (name === 'color') continue
      const own = new Float32Array(corners.length * itemSize)
      corners.forEach((from, to) => { for (let k = 0; k < itemSize; k++) own[to * itemSize + k] = array[from * itemSize + k] })
      part.setAttribute(name, new THREE.BufferAttribute(own, itemSize))
    }
    const own = material.clone()
    own.vertexColors = false
    own.color.multiply(new THREE.Color(...colour))
    return new THREE.Mesh(part, own)
  })
}

/** The file with this design. `kind` is 'glb' (everything, life size) or 'usdz' (the outside, for a `size` of 'table' or 'life'). */
export async function fileOf({ layout, spec }, kind, size = 'life') {
  const materials = makeMaterials()
  const groups = partsOf({ layout, spec }, materials).filter(({ floor }) => kind === 'glb' || floor === undefined).map(({ build }) => build())
  await drawn() // every pattern has its full detail
  const house = new THREE.Group()
  const { width, depth } = layout.plot
  house.scale.setScalar(size === 'life' ? FOOT : TABLE / Math.max(width, depth))
  house.position.set(-width / 2, 0, depth / 2).multiplyScalar(house.scale.x)
  const [ready, pictures] = [new Map(), new Map()]
  for (const group of groups) {
    group.getObjectByName('tops')?.removeFromParent()
    const meshes = []
    group.traverse((o) => { if (o.isMesh) meshes.push(o) })
    for (const { geometry, material } of meshes) {
      geometry.deleteAttribute('thing')
      if (!ready.has(material)) ready.set(material, plain(material, pictures))
      const { material: made, lay } = ready.get(material)
      if (lay) geometry.attributes.uv.applyMatrix3(lay)
      else geometry.deleteAttribute('uv')
      for (const part of kind === 'usdz' ? byColour(new THREE.Mesh(geometry, made)) : [new THREE.Mesh(geometry, made)]) {
        part.geometry = mergeVertices(part.geometry, 1e-4)
        house.add(part)
      }
    }
    dispose(group)
  }
  const scene = new THREE.Scene().add(house)
  scene.name = 'House'
  scene.updateMatrixWorld()
  if (kind === 'glb') {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
    return new Blob([await new GLTFExporter().parseAsync(scene, { binary: true })], { type: 'model/gltf-binary' })
  }
  const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js')
  return new Blob([await new USDZExporter().parseAsync(scene, { quickLookCompatible: true, maxTextureSize: 512 })], { type: 'model/vnd.usdz+zip' })
}
