// The sun over Karachi through the day, and what it does to the light, the sky and the lamps
import * as THREE from 'three'

const { sin, cos, PI } = Math
const { clamp, lerp } = THREE.MathUtils
const LATITUDE = (24.87 * PI) / 180
const LATE = 0.53 // hours: in Karachi the sun is highest at about 12:32
const LEAN = { june: 23.4, december: -23.4 } // how far north the sun stands
const FRONT = { north: 0, east: 90, south: 180, west: 270 }
const AWAY = 114 // how far from the house the light stands

/** The way to the sun. x points to the right of the house as seen from the street, y up and z to the street. */
export function sunAt({ hour, season }, facing) {
  const [turn, lean, front] = [(hour - LATE - 12) * 15, LEAN[season], FRONT[facing]].map((degrees) => (degrees * PI) / 180)
  const east = -cos(lean) * sin(turn)
  const north = sin(lean) * cos(LATITUDE) - cos(lean) * cos(turn) * sin(LATITUDE)
  const up = sin(lean) * sin(LATITUDE) + cos(lean) * cos(turn) * cos(LATITUDE)
  return new THREE.Vector3(north * sin(front) - east * cos(front), up, north * cos(front) + east * sin(front))
}

/** The sides of the house the sun shines on */
export const sunnySides = ({ x, y, z }) => (y < 0.02 ? [] : [['front', z], ['back', -z], ['left', -x], ['right', x]].filter(([, much]) => much > 0.17).map(([side]) => side))

// The light for each height of the sun, as the sine of its angle above the horizon. In between it is mixed.
// `soft` is what comes from the whole sky. The sky fades from `low` at the horizon to `top`, with `near` around the sun.
const TIMES = [
  { up: -0.3, sun: '#a9c0ee', strength: 0.6, soft: '#6d8cc9', much: 0.17, top: '#070d20', low: '#17233f', near: '#17233f', cloud: '#1e2a47', ground: '#0c111d', stars: 1, lamps: 1, exposure: 1.3 },
  { up: -0.1, sun: '#a9c0ee', strength: 0, soft: '#8092cc', much: 0.28, top: '#1c3162', low: '#6d5f82', near: '#e28d60', cloud: '#5b5479', ground: '#292a38', stars: 0.35, lamps: 1, exposure: 1.2 },
  { up: 0, sun: '#ff8a4a', strength: 0.4, soft: '#b9aed0', much: 0.52, top: '#46699f', low: '#f0ae8b', near: '#ffbd78', cloud: '#f3ab97', ground: '#8a7769', stars: 0, lamps: 0.8, exposure: 1.1 },
  { up: 0.14, sun: '#ffcf9c', strength: 3, soft: '#d6dcea', much: 0.85, top: '#5e94cc', low: '#f8dcc2', near: '#ffe6b6', cloud: '#fff0dd', ground: '#dccfba', stars: 0, lamps: 0.15, exposure: 1 },
  { up: 0.42, sun: '#ffe7c4', strength: 3.9, soft: '#dce8f2', much: 1, top: '#5c96cc', low: '#eee8dc', near: '#fbf4e4', cloud: '#fffcf6', ground: '#eee8dc', stars: 0, lamps: 0, exposure: 1 },
  { up: 1, sun: '#fff6e8', strength: 4.3, soft: '#dce8f2', much: 1, top: '#4f8dca', low: '#ebe9e2', near: '#ffffff', cloud: '#ffffff', ground: '#eee8dc', stars: 0, lamps: 0, exposure: 1 },
]
const MOON = new THREE.Vector3(0.42, 0.7, 0.58)

export function lightAt(way) {
  const i = Math.max(TIMES.findLastIndex(({ up }) => up <= way.y), 0)
  const [a, b] = [TIMES[i], TIMES[i + 1] ?? TIMES[i]]
  const share = a === b ? 0 : clamp((way.y - a.up) / (b.up - a.up), 0, 1)
  const mixed = Object.fromEntries(Object.keys(a).map((name) => [name, typeof a[name] === 'number' ? lerp(a[name], b[name], share) : new THREE.Color(a[name]).lerp(new THREE.Color(b[name]), share)]))
  const from = way.y > TIMES[1].up ? way.clone().setY(Math.max(way.y, 0.03)) : MOON.clone()
  return { ...mixed, way, from: from.setLength(AWAY) }
}
/** A warm afternoon, for as long as nobody moves the sun */
export const USUAL = {
  from: new THREE.Vector3(-55, 74, 66), sun: new THREE.Color('#fff0d8'), strength: 4, soft: new THREE.Color('#dce8f2'), much: 1, low: new THREE.Color('#eee8dc'), lamps: 0, exposure: 1,
}

/** A sky with the clouds of the `painted` one, in the colours of the hour */
export function skyDome(painted) {
  const uniforms = { painted: { value: painted }, stars: { value: 0 }, way: { value: new THREE.Vector3() } }
  for (const name of ['top', 'low', 'near', 'cloud', 'ground']) uniforms[name] = { value: new THREE.Color() }
  const dome = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    // As far away as can be, whichever way the camera moves
    vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }',
    fragmentShader: `uniform sampler2D painted; uniform vec3 way, top, low, near, cloud, ground; uniform float stars; varying vec3 at;
      void main() {
        vec3 d = normalize(at);
        float up = max(d.y, 0.0), lift = sqrt(up), towards = max(dot(d, way), 0.0);
        vec3 sky = mix(mix(low, top, lift), near, pow(towards, 5.0) * (1.0 - lift) * 0.9);
        // There are clouds where the painted sky is whiter than its own fade (see skyColour in patterns.js).
        float red = pow(textureLod(painted, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5), 0.0).r, 0.4545);
        float fade = mix(0.933, 0.361, lift);
        float white = smoothstep(0.02, 0.1, up) * clamp((red - fade) / (1.0 - fade), 0.0, 1.0);
        sky = mix(sky, mix(cloud, near, pow(towards, 3.0) * 0.5), white);
        sky += near * (1.0 - white * 0.6) * (smoothstep(0.9995, 0.9999, towards) * 5.0 + pow(towards, 260.0) * 0.5);
        vec3 grid = d * 150.0;
        float chance = fract(sin(dot(floor(grid), vec3(12.99, 78.23, 37.72))) * 43758.5);
        sky += stars * step(0.9975, chance) * (1.0 - white) * lift * smoothstep(0.4, 0.0, length(fract(grid) - 0.5));
        gl_FragColor = vec4(mix(ground, sky, smoothstep(-0.02, 0.01, d.y)), 1.0);
      }`,
  }))
  dome.frustumCulled = false
  dome.renderOrder = -1
  dome.visible = false
  const alone = new THREE.Scene().add(dome.clone()) // to see what glass and paint reflect
  alone.children[0].visible = true
  return {
    dome, alone,
    set(light) { for (const [name, uniform] of Object.entries(uniforms)) if (name in light) (uniform.value.copy ? uniform.value.copy(light[name]) : (uniform.value = light[name])) },
  }
}

/** Some lit windows for the houses around, on the grid of the "facade" pattern: two windows to 13 feet */
export function litWindows() {
  const [tiles, size] = [6, 128]
  const canvas = new OffscreenCanvas(tiles * size, tiles * size)
  const ctx = canvas.getContext('2d')
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < tiles * tiles * 2; i++) {
    const chance = (Math.sin(i * 12.99 + 4) * 43758.5) % 1
    if (Math.abs(chance) > 0.42) continue
    ctx.fillStyle = `hsl(${38 + chance * 20} 68% ${56 + chance * 40}%)`
    const [x, y] = [Math.floor(i / 2) % tiles, Math.floor(i / 2 / tiles)]
    ctx.fillRect((x + (i % 2 ? 308 : 62) / 512) * size, (y + 133 / 512) * size, (143 / 512) * size, (215 / 512) * size)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.setScalar(1 / (13 * tiles))
  return map
}
