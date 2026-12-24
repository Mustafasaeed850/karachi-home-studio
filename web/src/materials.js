// Pictures, the sky, and what everything is made of
import * as THREE from 'three'
import { PAPERS, STONES, clamp, noise, oval } from './patterns.js'
import { paperInk, texture } from './textures.js'

// ---- pictures ----

function picture(paint, size = 256) {
  const canvas = new OffscreenCanvas(size, size)
  const ctx = canvas.getContext('2d')
  ctx.scale(size / 256, size / 256)
  paint(ctx)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// A sprig of small leaves on a clear background
const sprig = (hue, sat, light, spread) => picture((ctx) => {
  for (let i = 0; i < 26; i++) {
    ctx.save()
    ctx.translate(128 + (noise(i, 1) - 0.5) * 180, 128 + (noise(i, 2) - 0.5) * 180)
    ctx.rotate(noise(i, 3) * 6.3)
    ctx.fillStyle = `hsl(${hue + noise(i, 4) * spread} ${sat}% ${light + noise(i, 5) * 16}%)`
    oval(ctx, 0, 0, 32, 13)
    ctx.strokeStyle = `hsl(${hue} ${sat}% ${light + 24}% / 0.5)`
    ctx.beginPath()
    ctx.moveTo(-30, 0)
    ctx.lineTo(30, 0)
    ctx.stroke()
    ctx.restore()
  }
})

const frondCard = () => picture((ctx) => {
  ctx.lineCap = 'round'
  for (let i = 0; i < 62; i++) {
    const x = 6 + i * 3.9
    for (const side of [-1, 1]) {
      ctx.strokeStyle = `hsl(${84 + noise(i, side + 2) * 16} 38% ${24 + noise(i, side + 5) * 18}%)`
      ctx.lineWidth = 3.4
      ctx.beginPath()
      ctx.moveTo(x, 128)
      ctx.lineTo(Math.min(x + 34, 254), 128 + side * (118 - Math.abs(i - 25) * 0.9))
      ctx.stroke()
    }
  }
  ctx.strokeStyle = '#8b8a4f'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(0, 128)
  ctx.lineTo(252, 128)
  ctx.stroke()
})

const wash = (ctx, ...stops) => {
  const sky = ctx.createLinearGradient(0, 0, 0, 256)
  stops.forEach((colour, i) => sky.addColorStop(i / (stops.length - 1), colour))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 256, 256)
}
const PAINTINGS = {
  shapes(ctx) {
    wash(ctx, '#ece3d0', '#e5d9c1')
    ctx.globalAlpha = 0.88
    for (const [colour, x, y, r] of [['#0f5c62', 90, 175, 78], ['#c98f4a', 172, 110, 52], ['#b4532f', 70, 78, 30], ['#23373b', 200, 200, 40]]) {
      ctx.fillStyle = colour
      oval(ctx, x, y, r, r)
    }
  },
  // Sunset over the sea at Clifton
  sea(ctx) {
    wash(ctx, '#39506b', '#c7795a', '#f0b56c', '#4a6b77', '#1f3a45')
    ctx.fillStyle = '#ffe9b8'
    oval(ctx, 158, 112, 20, 20)
    ctx.fillStyle = 'rgb(255 226 170 / 0.5)'
    for (let i = 0; i < 16; i++) ctx.fillRect(158 - 6 - noise(i) * 24, 136 + i * 6, 12 + noise(i, 2) * 46, 2)
    ctx.fillStyle = '#1a2a30'
    ctx.beginPath()
    ctx.moveTo(0, 256)
    ctx.lineTo(0, 214)
    ctx.quadraticCurveTo(90, 196, 256, 236)
    ctx.lineTo(256, 256)
    ctx.fill()
  },
  // A star pattern in gold
  stars(ctx) {
    wash(ctx, '#123f42', '#0b2c30')
    ctx.strokeStyle = '#d9b265'
    ctx.lineWidth = 2.4
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        for (const turn of [0, Math.PI / 4]) {
          ctx.save()
          ctx.translate(i * 64, j * 64)
          ctx.rotate(turn)
          ctx.strokeRect(-24, -24, 48, 48)
          ctx.restore()
        }
      }
    }
  },
  // Brush strokes in gold, in the manner of calligraphy
  calligraphy(ctx) {
    wash(ctx, '#1c1a17', '#2a251e')
    ctx.strokeStyle = '#d3a854'
    ctx.lineCap = 'round'
    for (const [wide, ...at] of [[13, 214, 78, 150, 40, 96, 96, 150, 132], [10, 150, 132, 206, 168, 126, 226, 48, 176], [8, 60, 60, 76, 104, 62, 140, 40, 150], [6, 196, 108, 188, 60, 186, 44, 192, 30]]) {
      ctx.lineWidth = wide
      ctx.beginPath()
      ctx.moveTo(at[0], at[1])
      ctx.bezierCurveTo(...at.slice(2))
      ctx.stroke()
    }
    ctx.fillStyle = '#d3a854'
    for (const [x, y] of [[112, 62], [128, 70], [90, 206], [172, 206]]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(0.8)
      ctx.fillRect(-5, -5, 10, 10)
      ctx.restore()
    }
  },
  // Dunes at dusk
  dunes(ctx) {
    wash(ctx, '#f3e3cd', '#e9b98f', '#c9785a')
    ctx.fillStyle = '#fff3df'
    oval(ctx, 176, 74, 24, 24)
    ;['#d79a72', '#b97353', '#8c4f3d', '#5a3630'].forEach((colour, i) => {
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.moveTo(0, 256)
      for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, 128 + i * 32 - Math.sin(x / (46 + i * 13) + i * 1.7) * (18 - i * 2))
      ctx.lineTo(256, 256)
      ctx.fill()
    })
  },
  planets(ctx) {
    wash(ctx, '#101b3f', '#273c78')
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 90; i++) oval(ctx, noise(i, 1) * 256, noise(i, 2) * 256, 0.5 + noise(i, 3) * 1.2, 0.5 + noise(i, 3) * 1.2)
    for (const [colour, x, y, r] of [['#f2a541', 74, 84, 34], ['#5fb0c9', 186, 66, 20], ['#d9634b', 190, 176, 30], ['#a8c66c', 88, 196, 16]]) {
      ctx.fillStyle = colour
      oval(ctx, x, y, r, r)
      ctx.fillStyle = 'rgb(0 0 0 / 0.18)'
      oval(ctx, x + r * 0.3, y + r * 0.24, r * 0.74, r * 0.74)
    }
    ctx.strokeStyle = '#f6d9a0'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(74, 84, 58, 14, -0.35, 0, 7)
    ctx.stroke()
  },
  rainbow(ctx) {
    wash(ctx, '#dff0f6', '#fdeef0')
    ctx.lineWidth = 11
    ;['#e58a8f', '#f0b782', '#f3dc8e', '#a5cf9f', '#92bcdc', '#b9a0d3'].forEach((colour, i) => {
      ctx.strokeStyle = colour
      ctx.beginPath()
      ctx.arc(128, 178, 98 - i * 11, Math.PI, 0)
      ctx.stroke()
    })
    ctx.fillStyle = '#fff'
    for (const x of [44, 212]) for (const [dx, dy, r] of [[-18, 6, 17], [0, -4, 22], [19, 6, 16]]) oval(ctx, x + dx, 182 + dy, r, r)
  },
  // What the television shows while nobody watches
  screen(ctx) {
    wash(ctx, '#0b1d2c', '#1c4c63', '#e08a4e', '#2a1b22')
    ctx.fillStyle = '#0a1016'
    ctx.beginPath()
    ctx.moveTo(0, 256)
    for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, 155 - Math.sin(x * 0.034 + 1) * 16 - Math.sin(x * 0.087) * 9)
    ctx.lineTo(256, 256)
    ctx.fill()
  },
  computer(ctx) {
    wash(ctx, '#f5f7f8', '#eef2f4')
    ctx.fillStyle = '#0f5c62'
    ctx.fillRect(0, 0, 256, 26)
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 3 ? '#c9d3d6' : '#8fb3b4'
      ctx.fillRect(18, 46 + i * 28, 60 + noise(i) * 70, 9)
      ctx.fillStyle = '#d99a4e'
      ctx.fillRect(168 + (i % 6) * 12, 210 - noise(i, 4) * 110, 8, noise(i, 4) * 110 + 20)
    }
  },
}

// Soft light on the ceiling around a hidden strip: inside a tray, around a floating panel, or in a round dome
function glowTexture(strengthAt) {
  const canvas = new OffscreenCanvas(128, 128)
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(128, 128)
  for (let i = 0; i < 128 * 128; i++) {
    const [x, y] = [i % 128, Math.floor(i / 128)]
    const strength = clamp(strengthAt(Math.min(x, y, 127 - x, 127 - y) / 64, Math.hypot(x - 63.5, y - 63.5) / 64))
    image.data.set([255, 214, 150, 255 * strength ** 1.8 * 0.75], i * 4)
  }
  ctx.putImageData(image, 0, 0)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

// ---- materials ----

const flat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra })
const patterned = (name, extra) => new THREE.MeshStandardMaterial({ ...texture(name), roughness: 0.85, ...extra })
const glossy = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06, ...extra })
const lit = (color, strength, extra) => {
  const material = new THREE.MeshBasicMaterial({ color, ...extra })
  material.color.multiplyScalar(strength)
  return material
}
const pane = (color, opacity) => new THREE.MeshPhysicalMaterial({ color, opacity, transparent: true, roughness: 0.24, metalness: 0.55, depthWrite: false })
const hung = (paint, extra) => new THREE.MeshStandardMaterial({ map: picture(paint), roughness: 0.7, ...extra })
const towards = (colour, other, amount) => new THREE.Color(colour).lerp(new THREE.Color(other), amount)

// Fills a black and white motif with two colours
function twoTone(name, ground, ink, extra) {
  const material = patterned(name, { color: ground, roughness: 0.9, ...extra })
  material.userData.ink = new THREE.Color(ink) // for the files of file3d.js
  material.onBeforeCompile = (shader) => {
    shader.uniforms.ink = { value: material.userData.ink }
    shader.fragmentShader = `uniform vec3 ink;\n${shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, ink, texture2D(map, vMapUv).r);')}`
  }
  return material
}

// Leaf cards are lit as if they were the ball they sit on, from both sides
function leaves(map, color = '#ffffff') {
  const material = new THREE.MeshStandardMaterial({ map, color, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, vertexColors: true })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
  }
  return material
}

// How dull each floor is. Stones that aren't here are polished.
const FLOORS = {
  travertine: 0.42, gadap_stone: 0.8, slate: 0.6, porcelain: 0.28, porcelain_grey: 0.4, ceramic: 0.14, checker: 0.12, hexagon: 0.25, cement_tiles: 0.42, mosaic: 0.16, terracotta: 0.6, brick: 0.85,
  terrazzo: 0.2, chips_green: 0.22, chips_red: 0.22, wood: 0.4, walnut: 0.36, grey_wood: 0.5, herringbone: 0.4, chevron: 0.4, parquet: 0.34, laminate: 0.32, vinyl: 0.5, concrete: 0.3, epoxy: 0.06,
}
// Outside walls: the pattern, how dull it is, and whether it takes the wall's colour or keeps its own
const OUTSIDE = {
  texture: ['graphy', 0.92, true], rock_wall: ['rock_wall', 0.96, true], stone: ['stone', 0.88], gadap_stone: ['gadap_wall', 0.92], travertine: ['travertine', 0.5], brick: ['brick', 0.88],
  gutka_brick: ['gutka_brick', 0.86], wood_panel: ['wood_panel', 0.5], louvres: ['louvres', 0.4, true], concrete: ['concrete_wall', 0.8], metal: ['cassette', 0.32, true], tiles: ['big_tiles', 0.24, true],
}
// The same for walls inside
const INSIDE = {
  plaster: ['trowel', 0.7, true], tiles: ['tiles', 0.14, true], brick: ['brick', 0.88], white_brick: ['white_brick', 0.7], stone: ['ledge', 0.88], wood_panel: ['wood_panel', 0.45], slats: ['slats', 0.5],
  fluted: ['fluted', 0.7, true], concrete: ['concrete_wall', 0.7],
}
// These take the colours of the design
const DYED = { wall: 'wall', trim: 'trim', base: 'trim', beams: 'trim', jali: 'trim', windows: 'frames', shutter: 'frames', door: 'door', doorJali: 'door' }
const ROOFS = { clay: ['clay', 0.8], slate: ['slates', 0.55], green: ['green', 0.3], metal: ['seams', 0.38], shingles: ['shingles', 0.95] }

// `extra` on top of `base`, which goes on making its materials only when they are needed
export const over = (base, extra) => Object.create(base, Object.getOwnPropertyDescriptors(extra))

export function makeMaterials() {
  const cache = {}
  const colours = { wall: '#ffffff', trim: '#ffffff', frames: '#ffffff', door: '#ffffff' }
  // Makes each material when it is first needed
  const lazy = (makers) => {
    const list = {}
    for (const [name, make] of Object.entries(makers)) {
      Object.defineProperty(list, name, { configurable: true, get() {
        const material = clipped(make())
        if (DYED[name]) material.color.set(colours[DYED[name]])
        Object.defineProperty(list, name, { value: material })
        return material
      } })
    }
    return list
  }
  const once = (key, make) => (cache[key] ??= clipped(make()))
  // In the floor plan the cut-off part of a wall shouldn't throw a shadow either.
  const clipped = (material) => Object.assign(material, { clipShadows: true })
  const both = { shadowSide: THREE.DoubleSide }
  const shared = lazy({
    // Outside
    wall: () => patterned('plaster', { ...both, roughness: 0.92 }), trim: () => patterned('plaster', { roughness: 0.85 }), base: () => patterned('ashlar', { roughness: 0.9 }), beams: () => patterned('timber', { roughness: 0.6 }),
    jali: () => patterned('jali', { alphaMap: texture('jali').map, map: null, alphaTest: 0.5, side: THREE.DoubleSide }), windows: () => flat('#20272a', { roughness: 0.38, metalness: 0.35 }),
    doorJali: () => patterned('jali', { alphaMap: texture('jali').map, map: null, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45 }), jaliWhite: () => patterned('jali', { color: '#fcfaf6', alphaMap: texture('jali').map, map: null, alphaTest: 0.5, side: THREE.DoubleSide }),
    shutter: () => patterned('timber', { roughness: 0.6 }), door: () => patterned('timber', { roughness: 0.42 }),
    roofTop: () => patterned('roof', both), clayRoof: () => patterned('clay', { roughness: 0.8 }), azulejo: () => patterned('azulejo', { roughness: 0.25 }), rubble: () => patterned('rubble', { roughness: 0.95 }), brick: () => patterned('brick'), ledge: () => patterned('gadap_wall'),
    laser: () => patterned('jali', { color: '#2a2622', alphaMap: texture('jali').map, map: null, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 }),
    steel: () => flat('#2a3033', { roughness: 0.42, metalness: 0.7 }), sheet: () => patterned('corrugated', { color: '#8d979b', roughness: 0.4, metalness: 0.6 }), shade: () => flat('#191715', { roughness: 1 }), solar: () => glossy('#ffffff', { ...texture('solar'), roughness: 0.2 }),
    glass: () => pane('#b9d0d6', 0.42), bronzeGlass: () => glossy('#4b3d33', { roughness: 0.05, metalness: 0.6 }), railGlass: () => pane('#d5e6e8', 0.2), stepGlass: () => pane('#bfe0dc', 0.55), bronzeSheet: () => flat('#7a5a3a', { transparent: true, opacity: 0.6, roughness: 0.2, side: THREE.DoubleSide }), spandrel: () => glossy('#7fa6b8', { roughness: 0.05, metalness: 0.85 }), frosted: () => flat('#dfe9ea', { transparent: true, opacity: 0.72, roughness: 0.5 }),
    ground: () => patterned('plaster', { color: '#cdbfa6' }), plot: () => patterned('paving', { color: '#d9d2c4' }), kerb: () => patterned('plaster', { color: '#b9b5ab' }),
    concrete: () => patterned('plaster', { color: '#bdb8ae' }), boulder: () => patterned('plaster', { color: '#8f8a80', roughness: 0.95 }), road: () => patterned('asphalt'), roadLine: () => flat('#dedacd'),
    city0: () => patterned('facade', { color: '#e2d8c4' }), city1: () => patterned('facade', { color: '#d6d3cb' }), city2: () => patterned('facade', { color: '#dcc7ad' }),
    cityRoof: () => patterned('plaster', { color: '#cfc8b9' }), trunk: () => patterned('timber', { color: '#8d7660', roughness: 0.95 }),
    leaf: () => leaves(sprig(82, 38, 25, 26)), flower: () => leaves(sprig(318, 68, 42, 22)), marigold: () => leaves(sprig(34, 92, 48, 14)), rose: () => leaves(sprig(350, 72, 40, 12)), lavender: () => leaves(sprig(262, 40, 52, 18)), frond: () => leaves(frondCard()),
    lawn: () => patterned('turf'), blades: () => patterned('turf', { color: '#d9f0ad', side: THREE.DoubleSide }), soil: () => patterned('plaster', { color: '#5b4534' }), sand: () => patterned('corrugated', { color: '#efe4cb', roughness: 1 }), paving: () => patterned('paving'), deck: () => patterned('wood'),
    pool: () => patterned('mosaic', { color: '#8fd8e6', roughness: 0.3 }), pond: () => new THREE.MeshPhysicalMaterial({ color: '#2f9db3', opacity: 0.6, transparent: true, roughness: 0.03, metalness: 0.1, depthWrite: false }),
    tank: () => glossy('#2a66a0', { clearcoat: 0.4, clearcoatRoughness: 0.4 }), tankLid: () => flat('#1d4a70'),
    car0: () => glossy('#8d999f', { metalness: 0.75, roughness: 0.32 }), car1: () => glossy('#f1f1ee', { metalness: 0.1 }),
    car2: () => glossy('#7a1a1c', { metalness: 0.5, roughness: 0.34 }), car3: () => glossy('#1b2b3d', { metalness: 0.6, roughness: 0.3 }),
    carGlass: () => glossy('#0f1518', { roughness: 0.05, metalness: 0.3 }),
    headlight: () => glossy('#f4f7f8', { roughness: 0.1, metalness: 0.4 }), tail: () => glossy('#8f1414'), tyre: () => flat('#17181a', { roughness: 0.95 }),
    collector: () => glossy('#14233a', { roughness: 0.15, metalness: 0.5 }), canvas: () => patterned('weave', { color: '#efe6d3', side: THREE.DoubleSide }),
    rattan: () => patterned('weave', { color: '#c79b5f', side: THREE.DoubleSide }),
    // Ceilings and lights
    panelLight: () => lit('#ffe9c4', 0.95), poolLight: () => lit('#6fd0ff', 1.6),
    ceiling: () => flat('#fbf9f5', { side: THREE.BackSide }), gypsum: () => flat('#fcfaf6', { ...both, roughness: 0.95 }), night: () => flat('#1a2440', both),
    skirting: () => flat('#f3efe7', { roughness: 0.45 }), light: () => lit('#ffe3b8', 2.6), lamp: () => lit('#ffdca4', 1.7), twinkle: () => lit('#dfe9ff', 2.4),
    glowIn: () => lit('#ffffff', 1.15, { map: glowTexture((edge) => 1 - edge / 0.55), transparent: true, depthWrite: false }),
    glowOut: () => lit('#ffffff', 1.15, { map: glowTexture((edge) => edge / 0.24), transparent: true, depthWrite: false }),
    glowRound: () => lit('#ffffff', 1.15, { map: glowTexture((edge, out) => (out > 1 ? 0 : 1 - (1 - out) / 0.7)), transparent: true, depthWrite: false }),
    // Furniture
    slat: () => patterned('timber', { color: '#a87445', roughness: 0.5 }), wood: () => patterned('timber', { color: '#9a6a42', roughness: 0.42 }),
    walnut: () => patterned('timber', { color: '#5f3d27', roughness: 0.4 }), white: () => flat('#f6f4ef', { roughness: 0.4 }),
    dark: () => flat('#2b2623', { roughness: 0.5 }), black: () => flat('#1c1e20', { roughness: 0.42, metalness: 0.4 }),
    linen: () => patterned('weave', { color: '#f6f2ea' }), fabric: () => patterned('weave', { color: '#a89c8a' }), fabricLight: () => patterned('weave', { color: '#d3cabb' }),
    rug: () => patterned('weave', { color: '#ddd2bf' }), clay: () => patterned('plaster', { color: '#b06f4c' }), leather: () => patterned('trowel', { map: null, color: '#5c3524', roughness: 0.38 }),
    sheer: () => patterned('silk', { color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: 0.5, depthWrite: false }),
    shapes: () => hung(PAINTINGS.shapes), sea: () => hung(PAINTINGS.sea), stars: () => hung(PAINTINGS.stars), planets: () => hung(PAINTINGS.planets), rainbow: () => hung(PAINTINGS.rainbow), calligraphy: () => hung(PAINTINGS.calligraphy), dunes: () => hung(PAINTINGS.dunes),
    tv: () => new THREE.MeshBasicMaterial({ map: picture(PAINTINGS.screen) }), computer: () => new THREE.MeshBasicMaterial({ map: picture(PAINTINGS.computer) }),
    screen: () => glossy('#0b0d0e', { roughness: 0.12 }), metal: () => flat('#c3c8ca', { roughness: 0.2, metalness: 0.95 }), brass: () => flat('#c49a52', { roughness: 0.26, metalness: 0.95 }),
    ceramic: () => glossy('#fbfbf9', { roughness: 0.25 }), water: () => glossy('#cfe3e6', { roughness: 0.05 }), crystal: () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, metalness: 0.2, opacity: 0.55, transparent: true, depthWrite: false, clearcoat: 1 }),
    mirror: () => flat('#eef4f4', { roughness: 0.02, metalness: 1 }), lines: () => flat('#46545a'),
    painted: () => flat('#ffffff', { vertexColors: true, roughness: 0.55 }), cloth: () => patterned('weave', { vertexColors: true, side: THREE.DoubleSide }),
  })
  const polished = (name, whole) => once(`stone ${name} ${whole}`, () => new THREE.MeshStandardMaterial({ ...texture(name, whole), roughness: FLOORS[name] ?? 0.1, ...both }))
  const slab = (name) => polished(name, true)
  const covering = (list, name, colour) => {
    const [pattern, roughness, tinted] = list[name]
    return once(`${pattern} ${tinted ? colour : ''}`, () => patterned(pattern, { roughness, ...(tinted ? { color: colour } : {}), ...both }))
  }
  return {
    // Outside colours follow the design
    outside(spec) {
      const { wall_material: cover, wall_colour: wall, fittings } = spec
      Object.assign(colours, { wall, trim: spec.trim_colour, frames: spec.window_colour, door: fittings.door_colour })
      for (const [name, part] of Object.entries(DYED)) Object.getOwnPropertyDescriptor(shared, name).value?.color.set(colours[part])
      const [tiles, dull] = ROOFS[spec.roof_tiles]
      return over(shared, {
        front: cover === 'paint' ? shared.wall : covering(OUTSIDE, cover, wall), stone: slab(fittings.stair_stone), stairStone: slab(fittings.stair_stone),
        accent: shared.canvas, soft: shared.linen, // cushions on the roof terrace; every room has its own
        roof: once(`roof ${tiles}`, () => patterned(tiles, { roughness: dull, ...both, ...(tiles === 'seams' ? { color: '#59656b', metalness: 0.45 } : {}) })),
      })
    },
    // What a room looks like. `style` holds the choices for this room.
    room(style) {
      const { wall, wall_finish: finish, floor, accent, cabinets, backsplash } = style
      const unit = (color) => once(`cabinet ${cabinets} ${color}`, () => glossy(color, {
        gloss: { roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.03 }, flat: { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.14 },
      }[cabinets] ?? { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }))
      const cabinet = unit(accent)
      return {
        wall: finish === 'marble' ? slab(style.stone)
          : PAPERS.includes(finish) ? once(`paper ${finish} ${wall} ${accent}`, () => twoTone(finish, wall, paperInk(wall, accent), both))
            : INSIDE[finish] ? covering(INSIDE, finish, wall) : once(`paint ${wall}`, () => patterned('paint', { color: wall, ...both })),
        frames: once(`frames ${wall}`, () => flat(towards(wall, '#ffffff', 0.45), { roughness: 0.55 })), // raised mouldings on the walls
        floor: floor === 'carpet' ? once(`carpet ${accent}`, () => patterned('carpet', { color: towards('#efe9df', accent, 0.3), roughness: 1, ...both }))
          : STONES.includes(floor) ? polished(floor, false) : once(`floor ${floor}`, () => patterned(floor === 'brick' ? 'pavers' : floor, { roughness: FLOORS[floor], ...both })),
        stone: slab(style.stone),
        accent: once(`accent ${accent}`, () => patterned('weave', { color: accent })),
        soft: once(`soft ${accent}`, () => patterned('weave', { color: towards('#f6f0e6', accent, 0.32), side: THREE.DoubleSide })),
        curtain: once(`curtain ${accent}`, () => patterned('silk', { color: towards('#f6f0e6', accent, 0.32), side: THREE.DoubleSide })),
        persian: once(`persian ${accent}`, () => twoTone('persian', towards(accent, '#3a1512', 0.25), '#eadbbd')),
        cabinet, upper: cabinets === 'two_tone' ? unit('#F6F3EC') : cabinet,
        splash: { slab: () => slab(style.stone), mosaic: () => once('mosaic splash', () => patterned('mosaic', { roughness: 0.14 })), brick: () => once('brick splash', () => patterned('white_brick', { roughness: 0.6 })),
          moroccan: () => once(`moroccan ${accent}`, () => patterned('fish_scale', { color: towards('#ffffff', accent, 0.35), roughness: 0.14 })), glass: () => once(`glass ${accent}`, () => glossy(towards('#e8efee', accent, 0.45), { roughness: 0.05 })),
        }[backsplash]?.() ?? once('tiled splash', () => patterned('splash', { roughness: 0.2 })),
        fan: once(`fan ${style.fan_colour}`, () => glossy(style.fan_colour, { roughness: 0.35, clearcoat: 0.6 })),
      }
    },
  }
}
