import { randomBytes } from 'node:crypto'
import https from 'node:https'
import { networkInterfaces } from 'node:os'
import express from 'express'
import { generate } from 'selfsigned'

// This computer's address on the home network. Networks of containers and virtual machines lead nowhere for a phone.
function address() {
  const all = Object.entries(networkInterfaces()).flatMap(([name, list]) => list.map((one) => ({ name, ...one })))
  const real = all.filter(({ name, family, internal, address }) => family === 'IPv4' && !internal && !address.startsWith('169.254.') && !/vethernet|virtual|vmware|docker|wsl/i.test(name))
  return (real.find(({ name }) => /wi-?fi|wlan/i.test(name)) ?? real[0])?.address
}

/**
 * A second, encrypted door to `app` for a phone on the same network. The camera of a phone only works on encrypted pages.
 * It is closed until open() is called, and only lets in who has the key in the address, which the page shows as a QR code.
 */
export function phoneDoor(app, { port, host = address }) {
  let door = null // { server, url }

  async function open() {
    if (door) return door.url
    const ip = host()
    if (!ip) throw Object.assign(new Error('This computer isn’t on a network. Connect it to the same Wi-Fi as your phone.'), { status: 409, expose: true })
    const key = randomBytes(16).toString('base64url')
    const visitors = express()
    visitors.disable('x-powered-by')
    visitors.use((req, res, next) => {
      if (req.query.key === key) return res.cookie('key', key, { httpOnly: true, secure: true, sameSite: 'strict' }).redirect('/?ar')
      if (req.headers.cookie?.split('; ').includes(`key=${key}`)) return next()
      res.status(403).type('text').send('Please scan the code on the computer again.')
    })
    visitors.use(app)
    const tomorrow = new Date(Date.now() + 24 * 3600_000)
    const { private: secret, cert } = await generate([{ name: 'commonName', value: 'Karachi Home Studio' }], {
      keyType: 'ec', algorithm: 'sha256', notAfterDate: tomorrow, extensions: [{ name: 'subjectAltName', altNames: [{ type: 7, ip }] }]
    })
    const server = https.createServer({ key: secret, cert }, visitors)
    await new Promise((done, fail) => server.once('error', fail).listen(port, ip, done))
    door = { server, url: `https://${ip}:${server.address().port}/?key=${key}` }
    return door.url
  }
  function close() {
    door?.server.close()
    door?.server.closeAllConnections()
    door = null
  }
  return { open, close, url: () => door?.url ?? null }
}
