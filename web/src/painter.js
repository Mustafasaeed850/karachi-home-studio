// A background worker that draws patterns (see textures.js)
import { draw, sky, swatch } from './patterns.js'

self.onmessage = async ({ data: { kind, args } }) => {
  if (kind === 'swatch') return postMessage(await swatch(...args).convertToBlob())
  const { canvas, bumps } = kind === 'sky' ? { canvas: sky(...args) } : draw(...args)
  // WebGL reads pictures from the bottom up, and can't turn one that comes as a bitmap.
  const images = await Promise.all([canvas, bumps].filter(Boolean).map((sheet) => createImageBitmap(sheet, { imageOrientation: 'flipY', premultiplyAlpha: 'none' })))
  postMessage(images, images)
}
