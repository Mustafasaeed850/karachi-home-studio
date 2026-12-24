import { existsSync } from 'node:fs'
import path from 'node:path'
import express from 'express'
import mongoose from 'mongoose'
import { Design, Message, Photo } from './models.js'
import { phoneDoor } from './phone.js'
import { use } from './watch.js'

const DIST = path.join(import.meta.dirname, '..', 'web', 'dist')

const fail = (status, message) => Object.assign(new Error(message), { status, expose: true })
const jpeg = (picture) => {
  if (typeof picture !== 'string' || !picture.startsWith('data:image/jpeg;base64,')) throw fail(400, 'The picture has to be a JPEG.')
  return Buffer.from(picture.split(',')[1], 'base64')
}
const send = (res, picture) => res.type('jpeg').set('cache-control', 'private, max-age=31536000, immutable').send(picture)

/** `api` is the address of the Python service. Saving needs an open mongoose connection; everything else works without one. */
export function createApp({ api, dist = DIST, phone = { port: 5443 } }) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.static(dist))
  app.use('/api', express.json({ limit: '1mb' }))

  async function ask(url, body) {
    try {
      const answer = await fetch(api + url, {
        ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(30_000)
      })
      return { status: answer.status, body: await answer.json() }
    } catch (error) {
      console.error(`The design service did not answer ${url}:`, error.message)
      throw fail(502, 'The design service isn’t running.')
    }
  }

  // Room plan, cost and price forecast, from the Python service

  app.get(['/api/areas', '/api/forecast'], async (req, res) => {
    const { status, body } = await ask(req.path)
    res.status(status).json(body)
  })
  app.post('/api/design', async (req, res) => {
    const { status, body } = await ask('/api/design', req.body ?? {})
    res.status(status).json(body)
  })

  const saving = () => mongoose.connection.readyState === 1
  const needsSaving = (req, res, next) => next(saving() ? undefined : fail(503, 'Saving needs MongoDB, and it isn’t running.'))

  // Chat. It also works without MongoDB, but then nothing is remembered.

  app.post('/api/chat', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
    if (!text || text.length > 500) throw fail(400, 'Please write a message of up to 500 letters.')
    const { status, body } = await ask('/api/understand', { text })
    if (status !== 200) throw fail(502, 'The chat model didn’t answer.')
    const { requests, sure, version, ms } = body
    const message = saving() && await Message.create({ text, requests, sure, version, ms })
    res.json({ ...body, id: message ? message.id : null })
  })
  app.use('/api/chat', needsSaving)
  app.get('/api/chat', async (req, res) => {
    const messages = await Message.find({ reply: { $exists: true } }).sort({ createdAt: -1 }).limit(30)
    res.json(messages.reverse().map(({ id, text, reply, outcome }) => ({ id, text, reply, outcome })))
  })
  app.patch('/api/chat/:id', async (req, res) => {
    const { reply, outcome, meant } = req.body ?? {}
    const message = mongoose.isValidObjectId(req.params.id) && await Message.findById(req.params.id)
    if (!message) throw fail(404, 'This message isn’t there any more.')
    message.set({ ...(reply !== undefined && { reply }), ...(outcome !== undefined && { outcome }), ...(Array.isArray(meant) && { meant }) })
    await message.save()
    res.sendStatus(204)
  })
  app.delete('/api/chat', async (req, res) => {
    await Message.deleteMany()
    res.sendStatus(204)
  })

  // Photos of houses. Reading one works without MongoDB too.

  const seen = ({ id, house, found, chosen }) => ({ id, house, found, chosen, picture: `/api/photos/${id}/picture` })
  app.post('/api/photos', async (req, res) => {
    const picture = jpeg(req.body?.picture)
    const { status, body } = await ask('/api/photo', { picture: req.body.picture })
    if (status !== 200) throw fail([400, 503].includes(status) ? status : 502, body.detail?.message ?? 'The photo model didn’t answer.')
    res.json(saving() ? seen(await Photo.create({ ...body, picture })) : { ...body, id: null, chosen: {}, picture: req.body.picture })
  })
  app.use('/api/photos', needsSaving)
  const findPhoto = async ({ params: { id } }) => {
    const photo = mongoose.isValidObjectId(id) && await Photo.findById(id)
    if (!photo) throw fail(404, 'This photo isn’t there any more.')
    return photo
  }
  app.get('/api/photos', async (req, res) => {
    res.json((await Photo.find().select('-picture').sort({ createdAt: -1 }).limit(12)).map(seen))
  })
  app.get('/api/photos/:id/picture', async (req, res) => { send(res, (await findPhoto(req)).picture) })
  app.patch('/api/photos/:id', async (req, res) => {
    const photo = await findPhoto(req)
    photo.set({ chosen: { ...req.body?.chosen } })
    await photo.save()
    res.sendStatus(204)
  })
  app.delete('/api/photos/:id', async (req, res) => {
    await (await findPhoto(req)).deleteOne()
    res.sendStatus(204)
  })

  // The models: how they were tested, and how they do in real use

  app.get('/api/models', async (req, res) => {
    const { status, body } = await ask('/api/models')
    if (status !== 200) throw fail(502, 'The models can’t be read.')
    res.json({ models: body, use: saving() ? await use() : null })
  })

  // Saved designs

  app.use('/api/designs', needsSaving)

  const row = ({ id, name, spec, cost, covered, updatedAt, picture }) => ({
    id, name, cost, covered, updatedAt, area: spec.area, use: spec.use, plot: spec.plot.area_sqyd, picture: picture ? `/api/designs/${id}/picture?${updatedAt.getTime()}` : null
  })
  const find = async ({ params: { id } }) => {
    const design = mongoose.isValidObjectId(id) && await Design.findById(id)
    if (!design) throw fail(404, 'This design isn’t there any more.')
    return design
  }
  // Only designs that can be built are kept, with the cost of the service instead of one the page sends.
  async function read({ name, spec, picture }) {
    const found = {}
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 60) throw fail(400, 'Please give it a name of up to 60 letters.')
      found.name = name
    }
    if (picture !== undefined) found.picture = jpeg(picture)
    if (spec !== undefined) {
      const { status, body } = await ask('/api/design', spec)
      if (status !== 200) throw fail(400, body.detail?.message ?? 'This design isn’t complete.')
      Object.assign(found, { spec: body.spec, cost: body.cost.total, covered: body.layout.covered_sqft })
    }
    return found
  }

  app.get('/api/designs', async (req, res) => {
    res.json((await Design.find().sort({ updatedAt: -1 }).limit(200)).map(row))
  })
  app.post('/api/designs', async (req, res) => {
    const { name, spec, picture } = req.body ?? {}
    if (!name || !spec) throw fail(400, 'Please send a name and a design.')
    res.status(201).json(row(await Design.create(await read({ name, spec, picture }))))
  })
  app.get('/api/designs/:id', async (req, res) => {
    const design = await find(req)
    res.json({ ...row(design), spec: design.spec })
  })
  app.put('/api/designs/:id', async (req, res) => {
    const design = await find(req)
    design.set(await read(req.body ?? {}))
    res.json(row(await design.save()))
  })
  app.delete('/api/designs/:id', async (req, res) => {
    await (await find(req)).deleteOne()
    res.sendStatus(204)
  })
  app.get('/api/designs/:id/picture', async (req, res) => {
    const { picture } = await find(req)
    if (!picture) throw fail(404, 'This design has no picture.')
    send(res, picture)
  })

  // The design on your phone, for AR. The door for the phone opens when you ask for the code.

  const door = phoneDoor(app, phone)
  let shared = null // the design on the computer, which the phone follows
  app.get('/api/phone', (req, res) => { res.json({ url: door.url(), spec: shared }) })
  app.post('/api/phone', async (req, res) => {
    if (!existsSync(path.join(dist, 'index.html'))) throw fail(503, 'The page for phones isn’t built yet. Run “npm run build” in the web folder, then try again.')
    shared = (await read({ spec: req.body?.spec ?? {} })).spec
    res.status(201).json({ url: await door.open() })
  })
  app.put('/api/phone', async (req, res) => {
    if (!door.url()) throw fail(404, 'No phone is connected.')
    shared = (await read({ spec: req.body?.spec ?? {} })).spec
    res.sendStatus(204)
  })
  app.delete('/api/phone', (req, res) => {
    door.close()
    res.sendStatus(204)
  })

  app.use('/api', () => { throw fail(404, 'There is nothing here.') })
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    const status = error.name === 'ValidationError' ? 400 : error.status ?? 500
    if (status === 500) console.error(error)
    res.status(status).json({ error: error.expose ? error.message : 'Something went wrong. Please try again.' })
  })
  return app
}
