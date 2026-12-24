// A background worker that takes the photos for the choices (see photos.js)
import { shoot } from './pictures.js'

self.onmessage = async ({ data }) => postMessage(await shoot(data).catch(() => null))
