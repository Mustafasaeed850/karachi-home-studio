// How the 3D view becomes a picture: soft light from many samples, outlines around what you point at, and name tags
import * as THREE from 'three'

// A name tag, with an optional second line in smaller type
export function label(text, height, small) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const lines = [[text, '600 40px', '#fff', 39], ...(small ? [[small, '500 31px', '#c6d4d7', 80]] : [])]
  const font = (size) => `${size} "Archivo Variable", "Segoe UI", sans-serif`
  const wide = Math.max(...lines.map(([words, size]) => { ctx.font = font(size); return ctx.measureText(words).width }))
  canvas.width = Math.ceil(wide) + 48
  canvas.height = small ? 108 : 72
  ctx.fillStyle = '#16292f'
  ctx.beginPath()
  ctx.roundRect(0, 0, canvas.width, canvas.height, 14)
  ctx.fill()
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  for (const [words, size, colour, y] of lines) {
    ctx.font = font(size)
    ctx.fillStyle = colour
    ctx.fillText(words, canvas.width / 2, y)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, toneMapped: false }))
  sprite.scale.set((height * canvas.width) / 72, (height * canvas.height) / 72, 1)
  sprite.userData.size = sprite.scale.clone()
  sprite.renderOrder = 10
  return sprite
}

// Drawing-style dimension line with end ticks
const ink = new THREE.LineBasicMaterial({ color: '#16292f' })
export function dimension(from, to, text) {
  const group = new THREE.Group()
  const along = to.clone().sub(from).normalize()
  const tick = new THREE.Vector3(-along.z, 0, along.x).multiplyScalar(0.8)
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(
    [from, to, from.clone().add(tick), from.clone().sub(tick), to.clone().add(tick), to.clone().sub(tick)],
  ), ink))
  const name = label(text, 2.1)
  name.position.copy(from).lerp(to, 0.5).setY(1)
  return [group, name]
}

// Draws the number of every thing (see parts.js) in red and green, and how far away it is in blue
const numbers = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: `attribute float thing; flat varying float number; varying vec3 seen;
    void main() { number = thing; vec4 p = modelViewMatrix * vec4(position, 1.0); seen = p.xyz; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `flat varying float number; varying vec3 seen;
    void main() { float n = floor(number + 0.5); gl_FragColor = vec4(mod(n, 256.0) / 255.0, floor(n / 256.0) / 255.0, min(length(seen) / FAR, 1.0), 1.0); }`,
  defines: { FAR: '51.0' },
})
export const FAR = 51
export function drawNumbers(renderer, scene, camera, target) {
  const { background } = scene
  scene.background = null
  scene.overrideMaterial = numbers
  renderer.setRenderTarget(target)
  renderer.setClearColor('#0000ff', 1)
  renderer.clear()
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  scene.overrideMaterial = null
  scene.background = background
}

// Keeps a running average of many renders of the same still view. Each one moves the sun, sky and room light a little,
// which gives soft shadows, gentle shading in corners and smooth edges.
export function averager(renderer) {
  const target = (type, options) => new THREE.WebGLRenderTarget(4, 4, { type, ...options })
  const live = target(THREE.HalfFloatType, { samples: 4 })
  const single = target(THREE.HalfFloatType)
  const things = target(THREE.UnsignedByteType, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  let [sum, spare] = [target(THREE.FloatType), target(THREE.FloatType)]
  const all = [live, single, things, sum, spare]
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  sheet.frustumCulled = false
  const flat = new THREE.Scene().add(sheet)
  const vertexShader = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
  const blend = new THREE.ShaderMaterial({
    uniforms: { before: { value: null }, now: { value: null }, share: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader,
    // Very bright glints are capped so one sample can't leave a speck.
    fragmentShader: `uniform sampler2D before; uniform sampler2D now; uniform float share; varying vec2 at;
      void main() { gl_FragColor = vec4(mix(texture2D(before, at).rgb, min(texture2D(now, at).rgb, vec3(8.0)), share), 1.0); }`,
  })
  const show = new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true })
  // A bright line along the edge of one thing, and a light tint over it
  const edge = new THREE.ShaderMaterial({
    uniforms: { things: { value: things.texture }, wanted: { value: 0 }, strength: { value: 1 }, pixel: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, transparent: true, vertexShader,
    fragmentShader: `uniform sampler2D things; uniform float wanted; uniform float strength; uniform vec2 pixel; varying vec2 at;
      float on(vec2 p) { vec4 c = texture2D(things, p); return abs(floor(c.r * 255.0 + 0.5) + floor(c.g * 255.0 + 0.5) * 256.0 - wanted) < 0.5 ? 1.0 : 0.0; }
      void main() {
        float around = 0.0;
        for (int i = 0; i < 16; i++) { float turn = float(i) * 0.7854; around += on(at + vec2(cos(turn), sin(turn)) * pixel * (i < 8 ? 1.0 : 2.2)); }
        float line = smoothstep(0.0, 0.55, 1.0 - abs(around / 8.0 - 1.0));
        float here = on(at);
        gl_FragColor = vec4(mix(vec3(0.03, 0.66, 0.62), vec3(0.62, 0.97, 0.92), line * 0.35), max(line * 0.95, here * 0.12) * strength);
      }`,
  })
  const paint = (material, to) => {
    sheet.material = material
    renderer.setRenderTarget(to)
    renderer.render(flat, eye)
    renderer.setRenderTarget(null)
  }
  const screen = (map, opacity) => {
    show.map = map
    show.opacity = opacity
    paint(show, null)
  }
  let [wide, high, scale] = [4, 4, 1]
  return {
    live, single, things,
    get scale() { return scale },
    set scale(to) {
      scale = to
      live.setSize(Math.round(wide * scale), Math.round(high * scale))
    },
    setSize(w, h) {
      for (const t of all) t.setSize(w, h)
      ;[wide, high] = [w, h]
      this.scale = scale
      edge.uniforms.pixel.value.set(1 / w, 1 / h)
    },
    add(n) {
      blend.uniforms.before.value = sum.texture
      blend.uniforms.now.value = single.texture
      blend.uniforms.share.value = 1 / n
      paint(blend, spare)
      ;[sum, spare] = [spare, sum]
    },
    // The quick picture fades over to the average of `n` samples.
    draw(n) {
      if (n < 16) screen(live.texture, 1)
      if (n) screen(sum.texture, Math.min(n / 16, 1))
    },
    outline(number, strength) {
      edge.uniforms.wanted.value = number
      edge.uniforms.strength.value = strength
      paint(edge, null)
    },
    dispose() { for (const t of all) t.dispose() },
  }
}
