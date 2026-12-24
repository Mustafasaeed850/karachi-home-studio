// Needs a running MongoDB. Uses its own database, which is emptied first and deleted at the end.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import https from 'node:https'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { Design, Message, Photo } from './models.js'

const DATABASE = 'karachi-home-studio-test'
const SPEC = { version: 4, area: 'dha', use: 'house', plot: { area_sqyd: 250, width_ft: 45 }, measurements: { rooms: {} }, rooms: {} }
const PICTURE = `data:image/jpeg;base64,${Buffer.from('small jpeg').toString('base64')}`
let web, service, base, reply, asked, dist

const go = async (method, url, body) => {
  const response = await fetch(base + url, { method, ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) })
  const bytes = Buffer.from(await response.arrayBuffer())
  let data = bytes
  try { data = JSON.parse(bytes) } catch { /* not JSON */ }
  return { status: response.status, data, bytes, type: response.headers.get('content-type') }
}
const save = async (changes) => (await go('POST', '/api/designs', { name: 'Our house', spec: SPEC, picture: PICTURE, ...changes }))

before(async () => {
  // Stands in for the Python service
  service = createServer(async (req, res) => {
    let text = ''
    for await (const part of req) text += part
    asked.push([req.method, req.url, text && JSON.parse(text)])
    const { status, body } = reply(text && JSON.parse(text))
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
  })
  await new Promise((done) => service.listen(0, '127.0.0.1', done))
  await mongoose.connect(`mongodb://127.0.0.1:27017/${DATABASE}`)
  dist = mkdtempSync(path.join(tmpdir(), 'studio-'))
  writeFileSync(path.join(dist, 'index.html'), 'the page')
  web = createApp({ api: `http://127.0.0.1:${service.address().port}`, dist, phone: { port: 0, host: () => '127.0.0.1' } }).listen(0, '127.0.0.1')
  await new Promise((done) => web.once('listening', done))
  base = `http://127.0.0.1:${web.address().port}`
})
beforeEach(async () => {
  asked = []
  reply = (spec) => ({ status: 200, body: { spec, cost: { total: [100, 200] }, layout: { covered_sqft: 3000 } } })
  await Design.deleteMany()
  await Message.deleteMany()
  await Photo.deleteMany()
})
after(async () => {
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
  web.close()
  service.close()
  rmSync(dist, { recursive: true })
})

test('designs and refusals of the Python service come through unchanged', async () => {
  assert.deepEqual((await go('POST', '/api/design', SPEC)).data.spec, SPEC)
  assert.deepEqual(asked, [['POST', '/api/design', SPEC]])
  reply = () => ({ status: 400, body: { detail: { message: 'Too high', fix: { storeys: 2 }, fix_label: 'Use 2 storeys' } } })
  const { status, data } = await go('POST', '/api/design', SPEC)
  assert.equal(status, 400)
  assert.equal(data.detail.fix.storeys, 2)
})

test('a design is saved with its picture, and its cost comes from the service', async () => {
  const { status, data } = await save({ cost: [1, 2] })
  assert.equal(status, 201)
  assert.deepEqual([data.name, data.area, data.plot, data.cost, data.covered], ['Our house', 'dha', 250, [100, 200], 3000])
  assert.deepEqual((await go('GET', '/api/designs')).data, [data])
  assert.deepEqual((await go('GET', `/api/designs/${data.id}`)).data.spec, SPEC)
  const picture = await go('GET', data.picture)
  assert.equal(picture.type, 'image/jpeg')
  assert.equal(picture.bytes.toString(), 'small jpeg')
})

test('saving again changes the design and puts it first', async () => {
  const { data: first } = await save()
  const { data: second } = await save({ name: 'Second' })
  reply = (spec) => ({ status: 200, body: { spec, cost: { total: [300, 400] }, layout: { covered_sqft: 3500 } } })
  const { data } = await go('PUT', `/api/designs/${first.id}`, { spec: { ...SPEC, storeys: 1 } })
  assert.deepEqual([data.name, data.cost], ['Our house', [300, 400]])
  assert.deepEqual((await go('GET', '/api/designs')).data.map((d) => d.id), [first.id, second.id])
  assert.equal((await go('GET', `/api/designs/${first.id}`)).data.spec.storeys, 1)
  assert.equal((await go('PUT', `/api/designs/${first.id}`, { name: '  New name ' })).data.name, 'New name')
})

test('a design can be deleted', async () => {
  const { data } = await save()
  assert.equal((await go('DELETE', `/api/designs/${data.id}`)).status, 204)
  assert.equal((await go('GET', `/api/designs/${data.id}`)).status, 404)
  assert.deepEqual((await go('GET', '/api/designs')).data, [])
})

test('what is wrong is refused, and nothing is saved', async () => {
  for (const wrong of [{ name: '' }, { name: 'x'.repeat(61) }, { name: { $ne: 1 } }, { spec: undefined }, { picture: 'data:text/html;base64,AAAA' }]) assert.equal((await save(wrong)).status, 400)
  reply = () => ({ status: 400, body: { detail: { message: 'Too high' } } })
  const { status, data } = await save()
  assert.deepEqual([status, data.error], [400, 'Too high'])
  reply = () => ({ status: 422, body: { detail: [{ msg: 'missing' }] } })
  assert.equal((await save()).status, 400)
  assert.equal(await Design.countDocuments(), 0)
  for (const id of ['nonsense', '507f1f77bcf86cd799439011']) assert.equal((await go('GET', `/api/designs/${id}`)).status, 404)
  assert.equal((await go('GET', '/api/nothing')).status, 404)
})

test('without the Python service the page gets a clear answer', async () => {
  const alone = createApp({ api: 'http://127.0.0.1:9' }).listen(0, '127.0.0.1')
  await new Promise((done) => alone.once('listening', done))
  const response = await fetch(`http://127.0.0.1:${alone.address().port}/api/areas`)
  assert.equal(response.status, 502)
  assert.match((await response.json()).error, /isn’t running/)
  alone.close()
})

test('the chat remembers what was said, how it was understood and what became of it', async () => {
  const understood = { requests: [{ do: 'add', thing: 'gym' }], sure: 0.97, others: [], version: 3, ms: 9 }
  reply = () => ({ status: 200, body: understood })
  const { status, data } = await go('POST', '/api/chat', { text: ' gym bana do ' })
  assert.equal(status, 200)
  assert.deepEqual(data, { ...understood, id: data.id })
  assert.deepEqual(asked, [['POST', '/api/understand', { text: 'gym bana do' }]])
  assert.deepEqual((await go('GET', '/api/chat')).data, []) // nothing was answered yet

  assert.equal((await go('PATCH', `/api/chat/${data.id}`, { reply: 'Gym: added', outcome: 'done' })).status, 204)
  assert.deepEqual((await go('GET', '/api/chat')).data, [{ id: data.id, text: 'gym bana do', reply: 'Gym: added', outcome: 'done' }])
  assert.equal((await go('PATCH', `/api/chat/${data.id}`, { outcome: 'undone', meant: [{ do: 'none' }] })).status, 204)
  const kept = await Message.findById(data.id)
  assert.deepEqual([kept.outcome, kept.reply, kept.meant], ['undone', 'Gym: added', [{ do: 'none' }]])

  assert.equal((await go('DELETE', '/api/chat')).status, 204)
  assert.equal(await Message.countDocuments(), 0)
})

test('the chat refuses empty and very long messages, and unknown outcomes', async () => {
  for (const text of ['', '  ', 'a'.repeat(501), 7, undefined]) assert.equal((await go('POST', '/api/chat', { text })).status, 400)
  assert.deepEqual(asked, [])
  reply = () => ({ status: 200, body: { requests: [{ do: 'none' }], sure: 0.3, others: [], version: 1, ms: 1 } })
  const { data } = await go('POST', '/api/chat', { text: 'hmm' })
  assert.equal((await go('PATCH', `/api/chat/${data.id}`, { outcome: 'eaten' })).status, 400)
  assert.equal((await go('PATCH', '/api/chat/123', { outcome: 'done' })).status, 404)
})

test('the plot rules and the price forecast come from the service', async () => {
  reply = () => ({ status: 200, body: { until: '2026-11' } })
  for (const url of ['/api/areas', '/api/forecast']) assert.deepEqual((await go('GET', url)).data, { until: '2026-11' })
  assert.deepEqual(asked.map(([method, url]) => `${method} ${url}`), ['GET /api/areas', 'GET /api/forecast'])
})

test('a photo is read, kept with what was chosen instead, and deleted', async () => {
  const read = { house: 0.98, found: { roof: [{ value: 'hip', sure: 0.9 }, { value: 'gable', sure: 0.1 }], storeys: [{ value: 2, sure: 0.8 }] }, version: 1, ms: 300 }
  reply = () => ({ status: 200, body: read })
  const { status, data } = await go('POST', '/api/photos', { picture: PICTURE })
  assert.equal(status, 200)
  assert.deepEqual(asked, [['POST', '/api/photo', { picture: PICTURE }]])
  assert.deepEqual([data.house, data.found, data.chosen], [0.98, read.found, {}])
  assert.equal((await go('GET', data.picture)).bytes.toString(), 'small jpeg')

  assert.equal((await go('PATCH', `/api/photos/${data.id}`, { chosen: { roof: 'gable' } })).status, 204)
  assert.deepEqual((await go('GET', '/api/photos')).data, [{ ...data, chosen: { roof: 'gable' } }])
  assert.equal((await go('DELETE', `/api/photos/${data.id}`)).status, 204)
  assert.deepEqual((await go('GET', '/api/photos')).data, [])
})

test('what isn’t a picture, or can’t be read, is refused with the reason', async () => {
  for (const picture of [undefined, 7, 'data:text/html;base64,AAAA']) assert.equal((await go('POST', '/api/photos', { picture })).status, 400)
  assert.deepEqual(asked, [])
  for (const [given, expected] of [[400, 400], [503, 503], [500, 502]]) {
    reply = () => ({ status: given, body: { detail: { message: 'Because' } } })
    assert.deepEqual(Object.values(await go('POST', '/api/photos', { picture: PICTURE })).slice(0, 2), [expected, { error: 'Because' }])
  }
  assert.equal(await Photo.countDocuments(), 0)
})

test('the page about the models shows how they do in real use', async () => {
  reply = () => ({ status: 200, body: { chat: { version: 3 } } })
  assert.deepEqual((await go('GET', '/api/models')).data, { models: { chat: { version: 3 } }, use: { days: 30 } })
  const said = (outcome, sure, meant, act = 'add') => ({ text: 'x', requests: [{ do: act }], sure, version: 3, ms: 4, outcome, meant })
  // Three changes were kept, one of them after a correction. A greeting changes nothing.
  await Message.create([said('done', 1), said('done', 1), said('done', 0.5, [{ do: 'set' }], 'open'), said('undone', 1, [{ do: 'none' }]), said('asked', 0.25), said('done', 0.75, undefined, 'hello')])
  const found = { roof: [{ value: 'hip', sure: 0.9 }], storeys: [{ value: 2, sure: 0.4 }] }
  await Photo.create([{ picture: Buffer.from('a'), house: 0.9, found, version: 1, ms: 300, chosen: { roof: 'flat' } }, { picture: Buffer.from('b'), house: 0.1, found, version: 1, ms: 300 }])
  const { use: { chat, photo } } = (await go('GET', '/api/models')).data
  assert.deepEqual([chat.count, chat.kept, chat.asked, chat.corrected, chat.sure, chat.ms, chat.perDay.length], [6, 0.75, 1 / 6, 2, 0.75, 4, 1])
  assert.deepEqual(photo, { count: 2, houses: 1, kept: 0.75, corrected: 1, sure: 0.5, ms: 300 })
})

test('a phone gets in with the key of the QR code, follows the design, and is locked out again', async () => {
  // Like a phone after "Proceed anyway": the certificate is this computer's own.
  const visit = (url, cookie) => new Promise((done, fail) => {
    https.get(url, { agent: false, rejectUnauthorized: false, headers: { cookie: cookie ?? '' } }, async (res) => {
      let text = ''
      for await (const part of res) text += part
      done({ status: res.statusCode, text, cookie: res.headers['set-cookie']?.[0].split(';')[0], rules: res.headers['set-cookie']?.[0], to: res.headers.location })
    }).on('error', fail)
  })
  assert.deepEqual((await go('GET', '/api/phone')).data, { url: null, spec: null })
  assert.equal((await go('PUT', '/api/phone', { spec: SPEC })).status, 404)

  const { status, data: { url } } = await go('POST', '/api/phone', { spec: SPEC })
  const { origin } = new URL(url)
  assert.equal(status, 201)
  assert.equal((await go('POST', '/api/phone', { spec: SPEC })).data.url, url) // the same code as long as the door is open

  for (const [address, cookie] of [[origin], [`${origin}/api/phone`], [`${origin}/api/designs`], [`${origin}/?key=wrong`], [origin, 'key=wrong']]) assert.equal((await visit(address, cookie)).status, 403)
  const first = await visit(url)
  assert.deepEqual([first.status, first.to], [302, '/?ar'])
  assert.match(first.rules, /HttpOnly; Secure; SameSite=Strict/)
  assert.equal((await visit(`${origin}/?ar`, first.cookie)).text, 'the page')

  const moved = { ...SPEC, area: 'gulshan' }
  assert.equal((await go('PUT', '/api/phone', { spec: moved })).status, 204)
  assert.deepEqual(JSON.parse((await visit(`${origin}/api/phone`, first.cookie)).text).spec, moved)

  assert.equal((await go('DELETE', '/api/phone')).status, 204)
  await assert.rejects(visit(`${origin}/?ar`, first.cookie), /ECONNREFUSED/)
})
