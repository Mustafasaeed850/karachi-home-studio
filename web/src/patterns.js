// The patterns of every stone, floor, wall and roof, and the sky. They are drawn by code, so there are no picture files to load
// or license. This file runs in the background workers of textures.js.

// ---- noise ----

// Repeatable "random" numbers, so a pattern doesn't change when another option does
export const noise = (a, b = 0) => (((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1) + 1) % 1

// Smooth cloudy noise that repeats without a seam, used for veins, grain, wear and relief
const SIZE = 512
function field(octaves) {
  const sum = new Float32Array(SIZE * SIZE)
  for (const [cells, weight] of octaves) {
    const step = SIZE / cells
    const grid = Float32Array.from({ length: cells * cells }, (_, i) => noise(i, cells))
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const [gx, gy] = [Math.floor(x / step), Math.floor(y / step)]
        let [tx, ty] = [x / step - gx, y / step - gy]
        tx = tx * tx * (3 - 2 * tx)
        ty = ty * ty * (3 - 2 * ty)
        const at = (a, b) => grid[((b % cells) * cells) + (a % cells)]
        sum[y * SIZE + x] += weight * ((at(gx, gy) * (1 - tx) + at(gx + 1, gy) * tx) * (1 - ty) + (at(gx, gy + 1) * (1 - tx) + at(gx + 1, gy + 1) * tx) * ty)
      }
    }
  }
  return sum
}
let [clouds, specks] = [null, null]
const cloud = (x, y) => (clouds ??= field([[4, 0.4], [8, 0.27], [16, 0.17], [32, 0.1], [64, 0.06]]))[((y & 511) << 9) | (x & 511)]
const speck = (x, y) => (specks ??= field([[64, 0.25], [128, 0.45], [256, 0.3]]))[((y & 511) << 9) | (x & 511)]
const between = (at) => (x, y) => {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [s, t] = [x - i, y - j]
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
}
export const soft = between(cloud)
const grains = between(speck)

// ---- ways to draw a pattern on a sheet 512 units wide ----

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, t) => a + (b - a) * t
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const clamp = (v) => Math.min(Math.max(v, 0), 1)
const ridge = (n, sharp) => (1 - Math.abs(2 * n - 1)) ** sharp // thin lines where the noise crosses its middle

// Works out every pixel from its position
const pixels = (colour) => (ctx) => {
  const size = ctx.canvas.width
  const image = ctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) {
    const [r, g, b] = colour(((i % size) * SIZE) / size, (Math.floor(i / size) * SIZE) / size)
    image.data[i * 4] = r
    image.data[i * 4 + 1] = g
    image.data[i * 4 + 2] = b
    image.data[i * 4 + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
}

const courses = (rows, cols, gap, joint, colour) => (ctx) => {
  ctx.fillStyle = joint
  ctx.fillRect(0, 0, SIZE, SIZE)
  const [h, w] = [SIZE / rows, SIZE / cols]
  for (let r = 0; r < rows; r++) {
    for (let c = -1; c < cols; c++) {
      ctx.fillStyle = colour(noise(r, (c + cols) % cols))
      ctx.fillRect((c + (r % 2) / 2) * w + gap / 2, r * h + gap / 2, w - gap, h - gap)
    }
  }
}

function lattice(ctx, cells, colour, line = 2) {
  ctx.strokeStyle = colour
  ctx.lineWidth = line
  for (let i = 0; i <= cells; i++) {
    const p = (i * SIZE) / cells
    ctx.beginPath()
    ctx.moveTo(p, 0)
    ctx.lineTo(p, SIZE)
    ctx.moveTo(0, p)
    ctx.lineTo(SIZE, p)
    ctx.stroke()
  }
}

// Stone for floors in 2 ft tiles, each cut from another part of the block, and as one big slab for worktops and walls
const stone = (at, joint) => [8, pixels((u, v) => {
  if (u % 128 < 0.9 || v % 128 < 0.9) return joint
  const [i, j] = [Math.floor(u / 128), Math.floor(v / 128)]
  return at(u + noise(i, j) * SIZE, v + noise(j, i + 7) * SIZE)
}), pixels(at)]
const grout = (base) => blend(base, [70, 66, 60], 0.45)

// Soft clouds of colour crossed by veins. `layers` lays the colours in waves instead, as in onyx.
const veined = ([base, haze, vein, thread], { layers = 0, swirl = 0.7, cloudy = 3.4, veins = 0.85 }) => (a, b) => {
  const bend = soft(a * 1.1, b * 1.1) * 260
  if (layers) {
    const wave = ((b + a * 0.3 + bend * swirl + soft(a * 0.4, b * 0.4 + 70) * 370 * swirl) * layers) / SIZE
    const t = wave - Math.floor(wave)
    const c = blend(base, haze, clamp(0.5 + 0.55 * Math.sin(wave * 6.283) + (noise(Math.floor(wave), 5) - 0.5) * 0.9))
    return blend(blend(c, thread, ridge(clamp(t * 1.6 - 0.2), 9) * 0.7), vein, ridge(clamp(t * 3 - 1.6), 5) * veins)
  }
  const fade = clamp((soft(a * 0.7 + 90, b * 0.7) - 0.36) * 4)
  const wide = ridge(soft(a * 0.42 + bend, b * 0.62 + bend * 0.5), 26) * fade
  const thin = ridge(soft(a * 1.15 - bend * 0.8 + 200, b * 0.8 + bend + 60), 34) * 0.6
  const c = blend(base, haze, clamp((soft(a * 0.8 + bend * 0.4, b * 0.8) - 0.38) * cloudy))
  return blend(blend(c, thread, thin * 0.75), vein, wide * veins)
}
const marble = (colours, options = {}) => {
  const tones = colours.map(rgb)
  return stone(veined(tones, options), grout(tones[0]))
}
// Granite is made of crystals: a colour, how fine they are and how much of the stone they take
const granite = (ground, ...crystals) => {
  const base = rgb(ground)
  const tones = crystals.map(([colour, fine, share]) => [rgb(colour), fine, 0.72 - share * 0.44])
  return stone((a, b) => tones.reduce((c, [tone, fine, from], k) => blend(c, tone, clamp((grains(a * fine + k * 137, b * fine + k * 59) - from) * 12)), base), grout(base))
}

// Wood grain running along `along`. `seed` picks another board.
const grain = (across, along, seed) => {
  const streak = soft(across * 5.5 + seed * 997, along * 0.42 + seed * 313) - 0.5
  const fibre = soft(across * 17 + seed * 71, along * 1.3) - 0.5
  const ring = ridge(soft(across * 1.4 + seed * 511, along * 0.16 + seed * 77), 5)
  return clamp(0.56 + streak * 1.5 + fibre * 0.8 - ring * 0.3 + (noise(seed, 3) - 0.5) * 0.36)
}
const boards = (count, dark, light, seam = 0.5) => {
  const [low, high] = [rgb(dark), rgb(light)]
  const wide = SIZE / count
  return pixels((u, v) => {
    const i = Math.floor(u / wide)
    const along = (v + noise(i, 9) * SIZE) % SIZE
    if (u % wide < 1.1 || along % 256 < 1.4) return blend(low, [0, 0, 0], seam)
    return blend(low, high, grain(u, along, noise(i, along < 256 ? 1 : 2)))
  })
}
// Blocks laid in a zigzag: lying blocks and standing blocks take turns along the diagonal. They are `long` times as long as wide.
const zigzag = (long, joint, paint) => {
  const cell = 32
  return pixels((u, v) => {
    const [i, j] = [Math.floor(u / cell), Math.floor(v / cell)]
    const step = (((i - j) % (2 * long)) + 2 * long) % (2 * long)
    const lying = step < long
    const along = lying ? step * cell + (u % cell) : (2 * long - 1 - step) * cell + (v % cell)
    const across = lying ? v % cell : u % cell
    if (across < 1.3 || along < 1.3) return joint
    const [a, b] = lying ? [(i - step + 16) % 16, j] : [i, (j - (2 * long - 1 - step) + 16) % 16]
    return paint(across, along, noise(a * 3 + (lying ? 1 : 0), b + 5), u, v)
  })
}
const planks = (dark, light) => {
  const [low, high] = [rgb(dark), rgb(light)]
  return [blend(low, [0, 0, 0], 0.5), (across, along, seed) => blend(low, high, grain(across + 40, along, seed))]
}
// Boards cut at an angle, meeting in points
const chevron = (dark, light) => {
  const [joint, paint] = planks(dark, light)
  return pixels((u, v) => {
    const column = Math.floor(u / 128)
    const along = column % 2 ? 128 - (u % 128) : u % 128
    const slant = v + along * 0.75
    const row = Math.floor(slant / 32)
    if (along < 1.2 || along > 127.2 || slant % 32 < 1.3) return joint
    return paint(slant % 32, along * 1.25, noise(row % 16, column + 3))
  })
}
// Squares of short strips, turned one after the other
const parquet = (dark, light) => {
  const [joint, paint] = planks(dark, light)
  return pixels((u, v) => {
    const [i, j] = [Math.floor(u / 64), Math.floor(v / 64)]
    const [across, along] = (i + j) % 2 ? [u % 64, v % 64] : [v % 64, u % 64]
    if (across % 12.8 < 0.9 || along < 0.9) return joint
    return paint(across % 12.8, along + 60 * noise(i, j), noise(i * 5 + Math.floor(across / 12.8), j))
  })
}
// Even square tiles, `count` across. `colour` gets each tile's own random number.
const squares = (count, gap, joint, colour) => (ctx) => {
  plain(joint)(ctx)
  const t = SIZE / count
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < count; j++) {
      ctx.fillStyle = colour(noise(i, j + 2), i, j)
      ctx.fillRect(i * t + gap / 2, j * t + gap / 2, t - gap, t - gap)
    }
  }
}
// Layers of split stone with uneven lengths
const ledge = (rows, least, most, joint, colour) => (ctx) => {
  plain(joint)(ctx)
  const h = SIZE / rows
  for (let r = 0; r < rows; r++) {
    const wide = []
    for (let left = SIZE, k = 0; left > 0; k++) {
      const w = left < most ? left : least + noise(r, k) * (most - least)
      wide.push(w)
      left -= w
    }
    let x = noise(r, 77) * SIZE
    wide.forEach((w, k) => {
      ctx.fillStyle = colour(noise(r + 9, k), noise(k, r + 31))
      for (const at of [x % SIZE, (x % SIZE) - SIZE]) ctx.fillRect(at + 0.8, r * h + 0.8, w - 1.6, h - 1.6)
      x += w
    })
  }
}
// Rough stones of any shape, fitted together
const rubble = (joint, colour) => pixels((u, v) => {
  const [n, cell] = [7, SIZE / 7]
  const [gx, gy] = [Math.floor(u / cell), Math.floor(v / cell)]
  let [near, next, id] = [1e9, 1e9, 0]
  for (let i = gx - 1; i <= gx + 1; i++) {
    for (let j = gy - 1; j <= gy + 1; j++) {
      const [a, b] = [(i + n) % n, (j + n) % n]
      const d = Math.hypot((i + 0.15 + noise(a, b) * 0.7) * cell - u, ((j + 0.15 + noise(b, a + 9) * 0.7) * cell - v) * 1.35)
      if (d < near) [next, near, id] = [near, d, a * n + b]
      else next = Math.min(next, d)
    }
  }
  return blend(rgb(joint), colour(noise(id, 4), u, v), clamp((next - near) / 7))
})
// Rows that lap over the row below, for roofs
const lapped = (rows, cols, colour) => pixels((u, v) => {
  const [h, w] = [SIZE / rows, SIZE / cols]
  const row = Math.floor(v / h)
  const x = (u + (row % 2) * (w / 2)) % SIZE
  const edge = x % w < 1.6 ? 0.45 : 1
  const shade = 0.5 + 0.5 * clamp((v % h) / 9)
  return colour(noise(row, Math.floor(x / w)), u, v).map((c) => c * shade * edge)
})

// Repeats what is drawn on all sides, so a flower cut by one edge continues on the other
const seamless = (paint) => (ctx) => {
  for (const x of [-SIZE, 0, SIZE]) {
    for (const y of [-SIZE, 0, SIZE]) {
      ctx.save()
      ctx.translate(x, y)
      paint(ctx)
      ctx.restore()
    }
  }
}
// Wallpaper motifs are drawn white on black. The wall's own two colours are filled in later.
const motif = (paint) => (ctx) => {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  ctx.lineCap = ctx.lineJoin = 'round'
  seamless(paint)(ctx)
}
// One motif in each cell of a loose grid
const sprinkle = (cells, paint) => motif((ctx) => {
  const step = SIZE / cells
  for (let i = 0; i < cells * cells; i++) {
    const [c, r] = [i % cells, Math.floor(i / cells)]
    ctx.save()
    ctx.translate((c + 0.5 + (noise(i, 1) - 0.5) * 0.5) * step, (r + 0.5 + (c % 2) * 0.35 + (noise(i, 2) - 0.5) * 0.4) * step)
    paint(ctx, i, step)
    ctx.restore()
  }
})
export const oval = (ctx, x, y, rx, ry, turn = 0) => {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, turn, 0, 7)
  ctx.fill()
}
const star = (ctx, radius, points = 5, inner = 0.45) => {
  ctx.beginPath()
  for (let k = 0; k < points * 2; k++) ctx.lineTo(Math.sin((k * Math.PI) / points) * radius * (k % 2 ? inner : 1), -Math.cos((k * Math.PI) / points) * radius * (k % 2 ? inner : 1))
  ctx.closePath()
  ctx.fill()
}
const ornament = (ctx) => {
  for (const side of [1, -1]) {
    ctx.save()
    ctx.scale(side, 1)
    ctx.beginPath()
    ctx.moveTo(0, -120)
    ctx.bezierCurveTo(48, -88, 44, -48, 9, -26)
    ctx.bezierCurveTo(58, -58, 104, -24, 78, 26)
    ctx.bezierCurveTo(74, -2, 44, -8, 24, 12)
    ctx.bezierCurveTo(74, 20, 70, 78, 20, 86)
    ctx.bezierCurveTo(40, 64, 28, 42, 7, 46)
    ctx.lineTo(0, 120)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = '#000'
  oval(ctx, 0, -74, 9, 20)
  for (const side of [-1, 1]) oval(ctx, side * 50, -16, 5, 15, side * -0.7)
  ctx.fillStyle = '#fff'
}

const plain = (colour) => (ctx) => {
  ctx.fillStyle = colour
  ctx.fillRect(0, 0, SIZE, SIZE)
}

// How many feet one copy covers and how to draw it
const plankFloor = (long, dark, light) => {
  const [joint, paint] = planks(dark, light)
  return zigzag(long, joint, paint)
}
// The patterned cement tiles of old Karachi houses, and painted ones around Spanish doors
const encaustic = (ground, leaf, dot, joint) => (ctx) => {
  const t = 128
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      ctx.save()
      ctx.translate((i + 0.5) * t, (j + 0.5) * t)
      ctx.fillStyle = ground
      ctx.fillRect(-t / 2, -t / 2, t, t)
      ctx.fillStyle = leaf
      for (let q = 0; q < 4; q++) {
        ctx.rotate(Math.PI / 2)
        ctx.beginPath()
        ctx.moveTo(-t / 2, -t / 2)
        ctx.arc(-t / 2, -t / 2, t * 0.32, 0, Math.PI / 2)
        ctx.fill()
        oval(ctx, 0, -t * 0.27, t * 0.08, t * 0.19)
      }
      ctx.fillStyle = dot
      oval(ctx, 0, 0, t * 0.1, t * 0.1)
      ctx.restore()
    }
  }
  lattice(ctx, 4, joint, 2)
}
// Chips of stone set in cement and polished
const chips = (ground, count, size, ...colours) => (ctx) => {
  plain(ground)(ctx)
  for (let i = 0; i < count; i++) {
    const r = size * (0.3 + noise(i, 3))
    ctx.fillStyle = colours[i % colours.length]
    oval(ctx, r + noise(i, 1) * (SIZE - 2 * r), r + noise(i, 2) * (SIZE - 2 * r), r, r * (0.45 + noise(i, 4) * 0.5), noise(i, 5) * 3)
  }
}
// Rows of half round clay tiles, running down the slope
const halfRound = (dark, ...tones) => pixels((u, v) => {
  const [i, j] = [Math.floor(u / 64), Math.floor(v / 102.4)]
  const crown = Math.sin(((u % 64) / 64) * Math.PI)
  const lap = clamp((v % 102.4) / 15)
  return blend(dark, blend(...tones, noise(i, j)), (0.25 + 0.75 * crown ** 0.7) * (0.45 + 0.55 * lap))
})
// Rows of round scales, from the bottom row up. `ring` draws one scale.
const scales = (cols, ring) => (ctx) => {
  const w = SIZE / cols
  for (let row = cols * 2 + 2; row >= -1; row--) {
    for (let k = -1; k <= cols; k++) {
      ctx.save()
      ctx.translate((k + (row % 2 ? 0.5 : 0) + 0.5) * w, (row * w) / 2)
      ring(ctx, w / 2, noise((k + cols) % cols, ((row + cols * 4) % (cols * 2)) + 3))
      ctx.restore()
    }
  }
}
const disc = (ctx, r) => {
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, 7)
}
const grey = (tone) => [tone, tone, tone]

export const PATTERNS = {
  // walls outside and inside
  brick: [4, courses(16, 6, 4, '#b9aa9a', (n) => `hsl(${12 + n * 6} 45% ${36 + n * 12}%)`)],
  white_brick: [4, courses(16, 6, 5, '#cfcbc3', (n) => `hsl(40 12% ${88 + n * 8}%)`)],
  gutka_brick: [4, courses(30, 4, 3.4, '#8d7b6b', (n) => `hsl(${10 + n * 14} ${34 + n * 18}% ${28 + n * 26}%)`)],
  // Gizri, Karachi's yellow sandstone
  stone: [8, courses(8, 4, 4, '#a98f62', (n) => `hsl(${37 + n * 5} 42% ${62 + n * 13}%)`)],
  gadap_wall: [4, ledge(8, 70, 190, '#6f5f47', (n, k) => `hsl(${32 + k * 12} ${24 + n * 18}% ${46 + n * 26}%)`)],
  ledge: [3.4, ledge(18, 60, 210, '#3d3833', (n, k) => `hsl(${28 + k * 16} ${5 + k * 12}% ${42 + n * 30}%)`)],
  rubble: [6, rubble('#8e8472', (n, u, v) => { const t = 0.8 + 0.3 * soft(u * 3, v * 3); return blend([139, 121, 96], [214, 199, 170], n).map((c) => c * t) })],
  ashlar: [8, courses(8, 4, 4, '#bdbab4', (n) => `hsl(40 6% ${88 + n * 10}%)`)],
  // Coats of plaster are drawn white and take the wall's colour
  graphy: [4.5, pixels((u, v) => grey(224 + 40 * (soft(u * 9, v * 1.7) - 0.4)))],
  rock_wall: [8, (ctx) => { courses(8, 4, 5, '#b2b2b2', (n) => `hsl(0 0% ${91 + n * 8}%)`)(ctx) }],
  trowel: [6, pixels((u, v) => { const b = soft(u * 0.8, v * 0.8) * 220; return grey(226 + 60 * (soft(u * 1.6 + b, v * 0.9 - b) - 0.5)) })],
  fluted: [2.6, pixels((u) => grey(150 + 105 * Math.sin(((u % 32) / 32) * Math.PI) ** 0.55))],
  louvres: [2.4, pixels((u, v) => { const t = (v % 42.67) / 42.67; return grey(t > 0.86 ? 58 : 250 - 92 * t) })],
  cassette: [8, pixels((u, v) => (u % 256 < 3 || v % 170.67 < 3 ? grey(70) : grey(236 + 12 * noise(Math.floor(u / 256), Math.floor(v / 170.67)))))],
  big_tiles: [8, pixels((u, v) => {
    if (u % 256 < 1.4 || v % 128 < 1.4) return grey(150)
    const [i, j] = [Math.floor(u / 256), Math.floor(v / 128)]
    return grey(238 + 24 * (soft(u * 0.9 + noise(i, j) * 400, v * 0.9) - 0.5) + 8 * noise(j, i))
  })],
  // Cast in 4 ft panels, with the holes the shuttering leaves
  concrete_wall: [8, pixels((u, v) => {
    const [a, b] = [u % 256, v % 256]
    const hole = Math.min(...[50, 206].flatMap((x) => [50, 206].map((y) => Math.hypot(a - x, b - y))))
    if (a < 1.6 || b < 1.6) return [116, 113, 108]
    if (hole < 4) return [88, 85, 81]
    const tone = 170 + 70 * (soft(u * 0.7, v * 0.5) - 0.5) + 20 * (soft(u * 6, v * 6) - 0.5) + 8 * noise(Math.floor(u / 256), Math.floor(v / 256)) - (hole < 6 ? 20 : 0)
    return [tone, tone * 0.985, tone * 0.96]
  })],
  slats: [2.8, pixels((u, v) => {
    const i = Math.floor(u / 32)
    return u % 32 < 10 ? [26, 20, 16] : blend([92, 58, 33], [176, 122, 76], grain(u % 32, v, noise(i, 8)))
  })],
  wood_panel: [6, pixels((u, v) => {
    const row = Math.floor(v / 42.7)
    if (v % 42.7 < 3) return [30, 18, 11]
    return blend([74, 43, 24], [150, 96, 58], grain(v % 42.7, u + row * 170, noise(row, 6)))
  })],

  // marbles
  ziarat_white: marble(['#f7f6f2', '#e6e6e4', '#a9aeb3', '#c6c9cb'], { veins: 0.6 }),
  carrara: marble(['#eef0f1', '#cfd5d9', '#8f989f', '#b3bbc0'], { cloudy: 4.4 }),
  sunny_white: marble(['#ebe5d8', '#ddd3bf', '#bfb196', '#f8f4ea'], { veins: 0.6 }),
  sunny_grey: marble(['#b8b4ab', '#9b978e', '#eae5d8', '#86827a']),
  ziarat_grey: marble(['#9ca3a8', '#838b91', '#eef0f0', '#6b7379']),
  badal_grey: marble(['#cfd1d1', '#8b9194', '#6f767a', '#e6e7e6'], { cloudy: 6, veins: 0.4 }),
  botticina: marble(['#eddfc3', '#dfccaa', '#c2a577', '#f8efdc'], { veins: 0.45 }),
  tavera: marble(['#dcc3a1', '#c39f75', '#8a5f3d', '#f0e1c7'], { cloudy: 4 }),
  verona: marble(['#ebe5da', '#cdbfad', '#917b68', '#bfab95'], { cloudy: 4.2, veins: 0.7 }),
  zebrano: marble(['#eceae5', '#77767a', '#4a4a4e', '#fbfaf7'], { layers: 9, swirl: 0.22, veins: 0.6 }),
  indus_gold: marble(['#dcb063', '#bd8431', '#80501c', '#f4dfab'], { cloudy: 4.4 }),
  tropical: marble(['#b9ac97', '#84695a', '#ece2cf', '#5d6a5a'], { cloudy: 5 }),
  red_white: marble(['#8f3029', '#6a1f1b', '#f3e7de', '#cf9583'], { cloudy: 4 }),
  green_marble: marble(['#1f4b3a', '#123226', '#d5e4d6', '#5f8f78'], { cloudy: 4 }),
  black_white: marble(['#18191b', '#2a2c2f', '#f4f4f1', '#8f9296']),
  black_gold: marble(['#14120f', '#2c2720', '#c69c45', '#e6d6b4']),
  jet_black: marble(['#0f1011', '#191a1c', '#46484b', '#2b2d2f'], { veins: 0.4 }),
  honey_onyx: marble(['#e3a650', '#f4d79f', '#a9601f', '#fff2d4'], { layers: 4 }),
  green_onyx: marble(['#c6d9b0', '#83a878', '#93794a', '#f4f0da'], { layers: 4 }),
  white_onyx: marble(['#f6f1e6', '#e4d8bf', '#c2ab84', '#ffffff'], { layers: 4, veins: 0.7 }),
  // granites
  black_granite: granite('#1a1b1d', ['#33363a', 0.8, 0.5], ['#0b0c0d', 1, 0.45], ['#8a8d91', 1.5, 0.2]),
  nagar_grey: granite('#a9aaa9', ['#cfcfcc', 0.7, 0.55], ['#47484a', 0.9, 0.4], ['#f1efea', 1.3, 0.28]),
  nagar_pink: granite('#c79b8b', ['#ead4ca', 0.7, 0.52], ['#a8766a', 0.8, 0.45], ['#544d4b', 1, 0.36]),
  red_granite: granite('#8d3b31', ['#b9634f', 0.7, 0.5], ['#2b1c1c', 0.9, 0.42], ['#d8a594', 1.4, 0.2]),
  swat_white: granite('#e7e5e0', ['#c4c3bf', 0.7, 0.5], ['#ffffff', 0.9, 0.35], ['#38383a', 1, 0.3]),
  // other stones
  travertine: stone((a, b) => {
    const band = soft(a * 0.22, b * 2.1) * 0.7 + soft(a * 0.5, b * 5) * 0.3
    const pits = clamp((grains(a * 1.1 + 40, b * 3.6 + 90) - 0.66) * 7) * (band < 0.5 ? 0.75 : 0.2)
    return blend(blend([204, 178, 140], [240, 226, 200], clamp((band - 0.32) * 2.8)), [158, 130, 96], pits)
  }, [150, 128, 98]),
  gadap_stone: stone((a, b) => {
    const tone = blend([172, 146, 104], [222, 203, 163], clamp((soft(a * 0.9, b * 0.9) - 0.3) * 2.4))
    return blend(tone, [128, 100, 66], clamp((soft(a * 3.4, b * 3.4 + 50) - 0.6) * 5))
  }, [112, 96, 74]),
  slate: stone((a, b) => {
    const c = blend([58, 65, 70], [104, 110, 112], clamp((soft(a * 1.3, b * 0.8) - 0.32) * 2.6))
    return blend(c, [122, 98, 74], clamp((soft(a * 0.6 + 200, b * 0.6) - 0.62) * 5))
  }, [38, 41, 43]),

  // other floors
  porcelain: [8, (ctx) => {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = `hsl(35 7% ${68 + noise(i, j) * 4}%)`
        ctx.fillRect(i * 128, j * 128, 128, 128)
      }
    }
    lattice(ctx, 4, '#918d86', 2)
  }],
  porcelain_grey: [8, pixels((u, v) => {
    if (u % 256 < 1.2 || v % 128 < 1.2) return [104, 106, 108]
    const tone = 150 + 62 * (soft(u * 0.8 + noise(Math.floor(u / 256), Math.floor(v / 128)) * 400, v * 0.8) - 0.5) + 16 * (soft(u * 5, v * 5) - 0.5)
    return [tone, tone * 1.005, tone * 1.01]
  })],
  ceramic: [4, squares(4, 3, '#bdb4a4', (n) => `hsl(${36 + n * 6} 34% ${85 + n * 5}%)`)],
  checker: [4, (ctx) => {
    const [light, dark] = [veined(['#f2efe8', '#dedbd4', '#a7a7a5', '#c9c7c2'].map(rgb), {}), veined(['#1b1c1e', '#2a2c2e', '#8e8f90', '#4c4e50'].map(rgb), {})]
    pixels((u, v) => {
      const [i, j] = [Math.floor(u / 128), Math.floor(v / 128)]
      return u % 128 < 0.9 || v % 128 < 0.9 ? [92, 90, 87] : ((i + j) % 2 ? dark : light)(u + noise(i, j) * SIZE, v + noise(j, i + 7) * SIZE)
    })(ctx)
  }],
  hexagon: [4, pixels((u, v) => {
    const [w, h] = [SIZE / 14, SIZE / 16]
    let [near, next, black] = [1e9, 1e9, false]
    for (let r = Math.floor(v / h) - 1; r <= Math.floor(v / h) + 1; r++) {
      const half = (r + 16) % 2 ? 0.5 : 0
      for (let c = Math.floor(u / w - half) - 1; c <= Math.floor(u / w - half) + 1; c++) {
        const d = Math.hypot((c + half + 0.5) * w - u, (r + 0.5) * h - v)
        if (d < near) [next, near, black] = [near, d, (r + 16) % 4 === 0 && (c + 14 + ((r + 16) % 8 ? 3 : 0)) % 7 === 0]
        else next = Math.min(next, d)
      }
    }
    return blend([176, 172, 164], black ? [34, 36, 38] : [240, 238, 232], clamp((next - near - 1) / 2))
  })],
  cement_tiles: [4, encaustic('#efe6d2', '#1f5a5e', '#a8432f', '#c5b99f')],
  azulejo: [2, encaustic('#f6f1e4', '#1f4f9c', '#e0a53a', '#c9c3b4')],
  mosaic: [2.6, squares(32, 2.4, '#dfe3df', (n) => ['#5f9aa0', '#8dbcbc', '#dfe9e6', '#3f7680', '#bcd6d2', '#7fb0b4', '#cfdeda', '#c9a566'][Math.floor(n * 7.4)])],
  terracotta: [4, squares(4, 6, '#b79f86', (n) => `hsl(${15 + n * 8} 48% ${41 + n * 12}%)`)],
  pavers: [5.4, zigzag(2, [142, 128, 112], (across, along, seed, u, v) => blend([128, 62, 42], [188, 104, 72], seed * 0.7 + soft(u * 3, v * 3) * 0.4))],
  terrazzo: [5, chips('#e6e0d5', 620, 7, '#b5674a', '#3f5d5b', '#c9a063', '#7d7a75', '#faf8f3', '#54473f')],
  // The chip floors of older homes, cast in panels between brass strips
  chips_green: [4, (ctx) => { chips('#5d7f68', 1500, 5.5, '#eef0e6', '#2c3f35', '#a9bfa9', '#dfe5d5', '#7d9c86')(ctx); lattice(ctx, 1, '#c5a25a', 5) }],
  chips_red: [4, (ctx) => { chips('#8d4537', 1500, 5.5, '#f2e6d6', '#3e2521', '#c98e74', '#e9d3bb', '#a65e4b')(ctx); lattice(ctx, 1, '#c5a25a', 5) }],
  wood: [5, boards(10, '#7a4f2b', '#c99a66')],
  walnut: [5, boards(8, '#38220f', '#855a38')],
  grey_wood: [5, boards(8, '#77716a', '#bcb5aa')],
  herringbone: [6.4, plankFloor(4, '#6f4726', '#c4935c')],
  chevron: [6.4, chevron('#7a5230', '#cda06c')],
  parquet: [5, parquet('#6b431f', '#bd8850')],
  laminate: [6, boards(8, '#b18a5c', '#e3c89c', 0.3)],
  vinyl: [6, boards(8, '#8f8271', '#cbbfae', 0.12)],
  concrete: [10, pixels((u, v) => {
    const tone = 158 + 90 * (soft(u * 0.6, v * 0.6) - 0.5) + 16 * (soft(u * 4, v * 4) - 0.5)
    return [tone, tone * 0.99, tone * 0.97]
  })],
  epoxy: [12, pixels((u, v) => {
    const bend = soft(u * 0.7, v * 0.7) * 420
    return blend(blend([104, 118, 126], [188, 196, 198], soft(u * 0.5 + bend, v * 0.5 - bend)), [230, 233, 232], ridge(soft(u * 0.6 - bend, v * 0.7 + bend), 8) * 0.5)
  })],
  carpet: [3, plain('#efece6')],

  stripes: [2.2, motif((ctx) => {
    for (let x = 0; x < SIZE; x += 128) for (const [at, wide] of [[8, 50], [70, 4], [114, 4]]) ctx.fillRect(x + at, 0, wide, SIZE)
  })],
  damask: [2.6, motif((ctx) => {
    for (const [x, y] of [[128, 128], [384, 384]]) {
      ctx.save()
      ctx.translate(x, y)
      ornament(ctx)
      ctx.restore()
    }
    for (const [x, y] of [[384, 128], [128, 384]]) {
      ctx.save()
      ctx.translate(x, y)
      star(ctx, 34, 8, 0.5)
      ctx.restore()
    }
  })],
  floral: [2.8, sprinkle(4, (ctx, i) => {
    const size = 0.62 + noise(i, 5) * 0.5
    ctx.rotate(noise(i, 4) * 6.3)
    ctx.scale(size, size)
    ctx.globalAlpha = 0.45
    for (const turn of [0.5, 2.7, 4.6]) oval(ctx, Math.cos(turn) * 62, Math.sin(turn) * 62, 27, 11, turn)
    ctx.globalAlpha = 1
    for (let p = 0; p < 5; p++) oval(ctx, Math.cos(p * 1.257) * 25, Math.sin(p * 1.257) * 25, 25, 18, p * 1.257)
    ctx.fillStyle = '#555'
    oval(ctx, 0, 0, 10, 10)
    ctx.fillStyle = '#fff'
  })],
  geometric: [2.4, motif((ctx) => {
    ctx.lineWidth = 6
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const [x, y] = [i * 128 + 64, j * 128 + 64]
        for (const size of [64, 34]) {
          ctx.beginPath()
          ctx.moveTo(x, y - size)
          for (const [a, b] of [[size, 0], [0, size], [-size, 0]]) ctx.lineTo(x + a, y + b)
          ctx.closePath()
          ctx.stroke()
        }
        oval(ctx, x, y, 7, 7)
        oval(ctx, x + 64, y + 64, 9, 9)
      }
    }
  })],
  leaves: [3.4, sprinkle(3, (ctx, i) => {
    ctx.rotate(noise(i, 4) * 6.3)
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-92, 0)
    ctx.quadraticCurveTo(0, -16, 92, 0)
    ctx.stroke()
    for (let k = 0; k < 9; k++) {
      const x = -72 + k * 19
      const long = 38 * Math.sin(((k + 1.6) / 11) * Math.PI)
      ctx.globalAlpha = k % 2 ? 0.8 : 1
      for (const side of [-1, 1]) oval(ctx, x + long * 0.5, -6 + side * long * 0.72, long * 0.86, 7.5, side * 0.92)
    }
    ctx.globalAlpha = 1
  })],
  stars: [2.6, sprinkle(5, (ctx, i) => {
    ctx.rotate((noise(i, 4) - 0.5) * 0.9)
    if (i % 3) star(ctx, 13 + noise(i, 5) * 13)
    else oval(ctx, 0, 0, 5, 5)
  })],
  clouds: [4.6, sprinkle(3, (ctx, i) => {
    const size = 0.7 + noise(i, 5) * 0.45
    ctx.scale(size, size)
    for (const [x, y, rad] of [[-42, 6, 24], [-14, -10, 34], [22, -2, 29], [48, 10, 19]]) oval(ctx, x, y, rad, rad)
    ctx.fillRect(-56, 6, 116, 24)
    oval(ctx, -54, 18, 13, 12)
    oval(ctx, 58, 18, 13, 12)
  })],
  palms: [4, sprinkle(3, (ctx, i) => {
    ctx.rotate(noise(i, 4) * 6.3)
    ctx.lineWidth = 7
    for (let k = 0; k < 15; k++) {
      const x = -96 + k * 13.4
      const long = 64 * Math.sin(((k + 1.5) / 17) * Math.PI) ** 0.7
      ctx.globalAlpha = 0.62 + 0.38 * noise(i, k)
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(x, (x * x) / 900)
        ctx.quadraticCurveTo(x + long * 0.5, (x * x) / 900 + side * long * 0.35, x + long * 0.8, (x * x) / 900 + side * long)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-104, 12)
    ctx.quadraticCurveTo(0, -10, 100, 11)
    ctx.stroke()
  })],
  deco: [2.2, (ctx) => scales(4, (c, r) => {
    c.fillStyle = '#000'
    disc(c, r)
    c.fill()
    c.strokeStyle = '#fff'
    for (const [size, wide] of [[0.97, 5], [0.72, 3], [0.62, 3], [0.36, 5]]) {
      c.lineWidth = wide
      disc(c, r * size)
      c.stroke()
    }
    c.fillStyle = '#fff'
    disc(c, r * 0.14)
    c.fill()
  })(ctx)],
  checks: [1.6, motif((ctx) => {
    ctx.globalAlpha = 0.5
    for (let k = 0; k < 4; k++) {
      ctx.fillRect(k * 128, 0, 64, SIZE)
      ctx.fillRect(0, k * 128, SIZE, 64)
    }
    ctx.globalAlpha = 1
  })],
  dots: [2, motif((ctx) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const [x, y] of [[32, 32], [96, 96]]) oval(ctx, i * 128 + x, j * 128 + y, 15, 15)
  })],
  // An old carpet: borders around a medallion
  persian: [1, motif((ctx) => {
    ctx.lineWidth = 5
    for (const edge of [14, 24, 84, 94]) ctx.strokeRect(edge, edge, SIZE - 2 * edge, SIZE - 2 * edge)
    for (let k = 0; k < 9; k++) {
      for (const [x, y] of [[54 + k * 50.5, 54], [54 + k * 50.5, 458], [54, 54 + k * 50.5], [458, 54 + k * 50.5]]) {
        ctx.save()
        ctx.translate(x, y)
        star(ctx, 19, 6, 0.55)
        ctx.restore()
      }
    }
    ctx.save()
    ctx.translate(256, 256)
    for (const [radius, points, alpha] of [[142, 16, 0.55], [104, 12, 1], [58, 8, 0]]) {
      ctx.fillStyle = alpha ? `rgb(255 255 255 / ${alpha})` : '#000'
      star(ctx, radius, points, 0.82)
    }
    ctx.fillStyle = '#fff'
    star(ctx, 36, 8, 0.5)
    ctx.restore()
    for (const [x, y] of [[138, 138], [374, 138], [138, 374], [374, 374]]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(0.3, 0.3)
      ornament(ctx)
      ctx.restore()
    }
  })],

  plaster: [7, plain('#ffffff')],
  paint: [4, plain('#ffffff')],
  weave: [0.7, (ctx) => {
    const t = 16
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 32; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#ffffff' : '#dcdcdc'
        ctx.fillRect(i * t, j * t, t, t)
        ctx.fillStyle = 'rgb(0 0 0 / 0.14)'
        ctx.fillRect(i * t, j * t, (i + j) % 2 ? t : t * 0.2, (i + j) % 2 ? t * 0.2 : t)
      }
    }
  }],
  silk: [0.5, pixels((u, v) => grey(232 + 40 * (soft(u * 6, v * 0.5) - 0.5)))],
  timber: [2.6, pixels((u, v) => blend([140, 126, 112], [252, 249, 244], grain(u, v, 0.37)))],
  asphalt: [9, (ctx) => {
    plain('#5b5e60')(ctx)
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = `hsl(210 3% ${24 + noise(i, 3) * 36}%)`
      ctx.fillRect(noise(i, 1) * SIZE, noise(i, 2) * SIZE, 2, 2)
    }
  }],
  turf: [6, (ctx) => {
    plain('#4c6a2c')(ctx)
    for (let i = 0; i < 9000; i++) {
      ctx.strokeStyle = `hsl(${78 + noise(i, 3) * 24} 45% ${20 + noise(i, 4) * 24}%)`
      const [x, y] = [noise(i, 1) * SIZE, noise(i, 2) * SIZE]
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + noise(i, 5) * 6 - 3, y - 3 - noise(i, 6) * 7)
      ctx.stroke()
    }
  }],
  // One storey of a neighbouring house, 13 ft wide
  facade: [13, (ctx) => {
    plain('#ffffff')(ctx)
    for (const x of [62, 308]) {
      ctx.fillStyle = '#c9c4ba'
      ctx.fillRect(x - 13, 123, 169, 240)
      const pane = ctx.createLinearGradient(0, 133, 102, 358)
      pane.addColorStop(0, '#7d929b')
      pane.addColorStop(1, '#2c383e')
      ctx.fillStyle = pane
      ctx.fillRect(x, 133, 143, 215)
      ctx.fillStyle = '#39434a'
      ctx.fillRect(x + 69, 133, 6, 215)
      ctx.fillStyle = '#b5afa3'
      ctx.fillRect(x - 24, 108, 191, 13)
    }
  }],
  // Glazed bathroom tiles, 2 ft by 1 ft, with a hint of marble
  tiles: [4, pixels((u, v) => {
    if (u % 256 < 2.4 || v % 128 < 2.4) return [196, 196, 190]
    const [i, j] = [Math.floor(u / 256), Math.floor(v / 128)]
    const bend = soft(u + noise(i, j) * 400, v) * 200
    const tone = 255 - 26 * ridge(soft(u * 0.5 + bend + noise(i, j) * 512, v * 0.6 + noise(j, i + 4) * 512), 14) - 7 * noise(i, j + 2)
    return [tone, tone, tone]
  })],
  splash: [2, courses(8, 4, 3, '#cfccc4', (n) => `hsl(42 14% ${94 + n * 4}%)`)],
  fish_scale: [1.6, scales(4, (ctx, r, n) => {
    ctx.fillStyle = '#c4c0b6'
    disc(ctx, r)
    ctx.fill()
    ctx.fillStyle = `hsl(40 8% ${82 + n * 16}%)`
    disc(ctx, r - 3)
    ctx.fill()
  })],
  corrugated: [2, pixels((u) => grey(150 + 100 * (0.5 + 0.5 * Math.sin((u / 64) * Math.PI * 2))))],
  // Two by two solar cells with thin silver lines
  solar: [1.22, pixels((u, v) => {
    const [a, b] = [u % 256, v % 256]
    const corner = Math.min(a, 256 - a) + Math.min(b, 256 - b)
    if (a < 5 || b < 5 || corner < 34) return [150, 160, 172]
    if (a % 50 < 2.4) return [92, 104, 124]
    return blend([12, 20, 38], [22, 36, 62], soft(u * 0.6, v * 0.6))
  })],
  paving: [6, courses(6, 3, 5, '#a59d8e', (n) => `hsl(34 13% ${66 + n * 9}%)`)],
  roof: [8, courses(8, 8, 3, '#b3a48d', (n) => `hsl(28 28% ${68 + n * 6}%)`)],
  // Roofs
  clay: [4, halfRound([92, 38, 22], [196, 96, 62], [222, 134, 88])],
  green: [4, halfRound([14, 42, 32], [38, 104, 80], [74, 140, 110])],
  slates: [6, lapped(10, 6, (n, u, v) => blend(blend([66, 74, 82], [112, 120, 126], n), [92, 84, 80], soft(u * 2, v * 2) * 0.5))],
  shingles: [5, lapped(10, 5, (n, u, v) => { const t = 0.7 + 0.6 * soft(u * 9, v * 9); return blend([92, 72, 58], [142, 116, 94], n).map((c) => c * t) })],
  seams: [5.4, pixels((u) => (u % 128 < 5 ? grey(238) : u % 128 < 9 ? grey(120) : grey(212)))],
  // A pierced stone screen: black is cut away
  jali: [1.5, (ctx) => {
    plain('#fff')(ctx)
    ctx.fillStyle = '#000'
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.save()
        ctx.translate(128 + i * 256, 128 + j * 256)
        star(ctx, 96, 8, 0.74)
        ctx.fillStyle = '#fff'
        star(ctx, 34, 8, 0.7)
        for (let k = 0; k < 4; k++) {
          ctx.rotate(Math.PI / 4)
          ctx.fillRect(-5, -100, 10, 200)
        }
        ctx.fillStyle = '#000'
        ctx.restore()
        ctx.save()
        ctx.translate(i * 256, j * 256)
        for (const [x, y] of [[0, 0], [SIZE, 0], [0, SIZE], [SIZE, SIZE]]) {
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(Math.PI / 4)
          ctx.fillRect(-30, -30, 60, 60)
          ctx.restore()
        }
        ctx.restore()
      }
    }
  }],
}

export const STONES = Object.keys(PATTERNS).filter((name) => PATTERNS[name][2])
export const SHARP = [...STONES, 'wood', 'walnut', 'grey_wood', 'herringbone', 'chevron', 'parquet', 'laminate', 'vinyl', 'checker', 'hexagon'] // seen from close by, so drawn with more pixels
export const PAPERS = ['stripes', 'damask', 'floral', 'geometric', 'leaves', 'stars', 'clouds', 'palms', 'deco', 'checks', 'dots', 'persian']
// Drawn in white, to take a colour
export const WHITE = ['graphy', 'rock_wall', 'trowel', 'fluted', 'louvres', 'cassette', 'big_tiles', 'tiles', 'paint', 'plaster', 'fish_scale', 'carpet', 'seams']

// Relief depth (negative when the joints are the light part), grain and unevenness. Patterns that aren't here stay flat.
export const SURFACE = {
  brick: [-5, 0.5, 0.35], white_brick: [5, 0.5, 0.1], gutka_brick: [4, 0.5, 0.3], stone: [5, 0.9, 0.3], gadap_wall: [6, 1.6, 0.4], ledge: [7, 1.3, 0.3], rubble: [8, 1.2, 0.25],
  ashlar: [6, 0.6, 0.08], graphy: [4, 0.9, 0.05], rock_wall: [8, 2.6, 0.12], trowel: [5, 0.2, 0.05], fluted: [16, 0, 0], louvres: [9, 0, 0.03], cassette: [5, 0, 0.02], big_tiles: [2, 0, 0],
  concrete_wall: [5, 0.35, 0.06], slats: [9, 0.1, 0.05], wood_panel: [3, 0.25, 0.1], corrugated: [14, 0, 0.05],
  travertine: [2.5, 0.05, 0.02], gadap_stone: [1.5, 0.7, 0.1], slate: [3, 1.3, 0.08],
  porcelain: [2, 0, 0.06], ceramic: [2, 0.04, 0.05], hexagon: [2.4, 0, 0], mosaic: [2.6, 0, 0.05], terracotta: [4, 0.35, 0.3], pavers: [4, 0.5, 0.2],
  wood: [1, 0, 0], walnut: [1, 0, 0], grey_wood: [1, 0, 0], herringbone: [1, 0, 0], chevron: [1, 0, 0], parquet: [1, 0, 0], laminate: [0.7, 0, 0], vinyl: [0.6, 0, 0],
  cement_tiles: [0.6, 0.05, 0.12], azulejo: [1, 0.05, 0.08], carpet: [0, 1.7, 0.08],
  plaster: [0, 0.55, 0.09], paint: [0, 0.1, 0.008], weave: [1.4, 0.1, 0.05], silk: [1.2, 0, 0.02],
  timber: [0.7, 0, 0], asphalt: [1.6, 0.4, 0.3], turf: [2, 0.4, 0.45], facade: [0, 0.2, 0.16], tiles: [2.4, 0, 0], splash: [2.2, 0, 0.02], fish_scale: [4, 0.05, 0.04],
  paving: [4, 0.4, 0.3], roof: [3, 0.4, 0.35], clay: [9, 0.4, 0.16], green: [9, 0.1, 0.08], slates: [6, 0.6, 0.12], shingles: [5, 1.4, 0.1], seams: [7, 0, 0.04],
}

function sheet(size, paint) {
  const canvas = new OffscreenCanvas(size, size)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(size / SIZE, size / SIZE)
  paint(ctx)
  return canvas
}

// The colours of a pattern and the way its surface leans, as two pictures
export function draw(name, whole, size) {
  const canvas = sheet(size, PATTERNS[name][whole ? 2 : 1])
  const [relief, bumpy, uneven] = SURFACE[name] ?? [0, 0, 0]
  if (!relief && !bumpy && !uneven) return { canvas }
  const ctx = canvas.getContext('2d')
  const picture = ctx.getImageData(0, 0, size, size)
  const { data } = picture
  const height = new Float32Array(size * size)
  for (let i = 0; i < height.length; i++) {
    const [x, y] = [i % size, Math.floor(i / size)]
    height[i] = ((data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 765) * relief
    if (bumpy) height[i] += (cloud(x * 5, y * 5 + 99) + 0.4 * cloud(x * 11, y * 11)) * bumpy * 4
    if (!uneven) continue
    const tone = 1 + (cloud(x, y) - 0.5) * 2 * uneven + (cloud(x * 6, y * 6) - 0.5) * uneven * 0.6
    for (let c = 0; c < 3; c++) data[i * 4 + c] *= tone
  }
  if (uneven) ctx.putImageData(picture, 0, 0)

  // Turn the heights into surface directions, so light catches joints and grain
  const bumps = new OffscreenCanvas(size, size)
  const pen = bumps.getContext('2d')
  const out = pen.createImageData(size, size)
  const last = size - 1
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = height[y * size + ((x + last) % size)] - height[y * size + ((x + 1) % size)]
      const dy = height[((y + 1) % size) * size + x] - height[((y + last) % size) * size + x]
      const half = 127 / Math.hypot(dx, dy, 1)
      const i = (y * size + x) * 4
      out.data[i] = dx * half + 128
      out.data[i + 1] = dy * half + 128
      out.data[i + 2] = half + 128
      out.data[i + 3] = 255
    }
  }
  pen.putImageData(out, 0, 0)
  return { canvas, bumps }
}

// A small picture of a pattern for the buttons, lit from the side. `ground` and `ink` colour wallpapers and plasters.
export function swatch(name, whole, ground, ink, size = 160) {
  const { canvas, bumps } = draw(name, whole, size)
  const ctx = canvas.getContext('2d')
  const image = ctx.getImageData(0, 0, size, size)
  const lean = bumps?.getContext('2d').getImageData(0, 0, size, size).data
  const [low, high] = [ground, ink].map(rgb)
  for (let i = 0; i < image.data.length; i += 4) {
    let c = [image.data[i], image.data[i + 1], image.data[i + 2]]
    if (PAPERS.includes(name)) c = blend(low, high, c[0] / 255)
    else if (WHITE.includes(name)) c = c.map((v, k) => (v * low[k]) / 255)
    const light = lean ? 1 + ((lean[i + 1] - 128) - (lean[i] - 128)) / 480 : 1
    for (let k = 0; k < 3; k++) image.data[i + k] = c[k] * light
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

// Late afternoon sky with thin cloud and some dust near the ground. It is also what glass and paint outside reflect.
export function sky(w, h) {
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    const up = Math.sin((0.5 - y / h) * Math.PI)
    const flat = Math.cos((0.5 - y / h) * Math.PI)
    const base = skyColour(up)
    const reach = 95 / (up + 0.13)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      let c = base
      if (up > 0) {
        const turn = (x / w) * Math.PI * 2
        const n = soft(Math.cos(turn) * flat * reach + 700, Math.sin(turn) * flat * reach * 1.7 + 700)
        c = blend(base, [255, 252, 246], clamp((n - 0.5) * 4.2) * Math.min(up * 5, 1) * 0.78)
      }
      image.data.set([...c, 255], i)
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}
// `up` is the sine of the height above the horizon
export const skyColour = (up) => (up <= 0 ? [238, 232, 220] : blend([238, 232, 220], [92, 150, 204], up ** 0.5))
