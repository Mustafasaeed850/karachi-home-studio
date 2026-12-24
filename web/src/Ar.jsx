import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { encode } from 'uqr'
import { canAR, startAR } from './ar.js'
import { call } from './call.js'
import { Choice } from './controls.jsx'
import { fileOf } from './file3d.js'
import { storeyName } from './format.js'
import { Icon } from './icons.jsx'

const SIZES = [['table', 'On a table'], ['life', 'Life size']]
const quickLook = document.createElement('a').relList.supports('ar') // iPhones and iPads
export const onPhone = new URLSearchParams(location.search).has('ar') // opened with the QR code

// The house in the camera of a phone, or as a 3D file to take along
export default function Ar({ design, onFollow }) {
  const [camera, setCamera] = useState(null) // whether this device can show it through its camera
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState('')
  const [seen, setSeen] = useState(null) // { found, placed } while the camera is on
  const [size, setSize] = useState('table')
  const [floor, setFloor] = useState(null)
  const [phone, setPhone] = useState(null) // the address in the QR code
  const overlay = useRef(null)
  const live = useRef(null)

  useEffect(() => { canAR().then(setCamera) }, [])
  useEffect(() => { live.current?.use(design) }, [design])
  // The computer tells its design, and the phone follows it.
  useEffect(() => { if (!onPhone) call('/phone').then(({ url }) => setPhone(url), () => {}) }, [])
  useEffect(() => { if (phone) call('/phone', 'PUT', { spec: design.spec }).catch(() => setPhone(null)) }, [phone, design])
  useEffect(() => {
    if (!onPhone) return undefined
    let last = ''
    const timer = setInterval(() => call('/phone').then(({ spec }) => {
      const now = JSON.stringify(spec)
      if (last && now !== last) onFollow(spec)
      last = now
    }, () => {}), 2000)
    return () => clearInterval(timer)
  }, [])

  async function run(name, work) {
    setBusy(name)
    setProblem('')
    try {
      await work()
    } catch (error) {
      setProblem(error.message)
    }
    setBusy('')
  }
  const open = () => run('camera', async () => {
    const ended = () => { live.current = null; setSeen(null); setFloor(null); setSize('table') }
    live.current = await startAR(design, overlay.current, { tell: setSeen, onEnd: ended })
    setSeen({ found: false, placed: false })
  })
  const save = (kind) => run(kind, async () => {
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await fileOf(design, kind)), download: `house.${kind}` })
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
  })
  const resize = (next) => { setSize(next); setFloor(null); live.current.setSize(next) }
  const lift = (next) => { setFloor(next); live.current.setFloor(next) }

  const hint = !seen?.found && !seen?.placed ? `Move your phone slowly over ${size === 'life' ? 'the ground' : 'a table or the floor'}` : !seen.placed ? 'Tap to put your house there' : size === 'life' ? 'Walk around it, or walk in' : 'Drag to turn it, pinch to change its size'
  return (
    <div className="ar-page">
      {camera && (
        <>
          <p>Point your camera at a table, or at your plot, and your house stands there.</p>
          <button type="button" className="solid full" disabled={Boolean(busy)} onClick={open}><Icon name="ar" size={20} />Open the camera</button>
        </>
      )}
      {quickLook && <QuickLook key={JSON.stringify(design.spec)} design={design} />}
      {camera === false && !quickLook && !onPhone && (
        <>
          <p>See your house on a table, or life size on your plot, through the camera of your phone.</p>
          {phone ? <Code url={phone} onClose={() => run('phone', async () => { await call('/phone', 'DELETE'); setPhone(null) })} />
            : <button type="button" className="solid full" disabled={Boolean(busy)} onClick={() => run('phone', async () => setPhone((await call('/phone', 'POST', { spec: design.spec })).url))}><Icon name="ar" size={20} />Show the code for my phone</button>}
        </>
      )}
      {camera === false && !quickLook && onPhone && <p>This phone’s browser can’t place things in the camera picture. On Android, open this page in Chrome. The phone also needs Google Play Services for AR.</p>}
      {problem && <p className="problem">{problem}</p>}

      <h3>3D file</h3>
      <p>The whole house with its rooms, for Blender and other 3D programs.</p>
      <button type="button" className="soft" disabled={Boolean(busy)} onClick={() => save('glb')}>{busy === 'glb' ? 'Preparing…' : 'Save as GLB'}</button>

      {createPortal(
        <div className={seen ? 'ar-view on' : 'ar-view'} ref={overlay}>
          <p className="tip">{hint}</p>
          <button type="button" className="round" aria-label="Close the camera" onClick={() => live.current.stop()}><Icon name="close" size={20} /></button>
          <div className="ar-bar">
            {seen?.placed && size === 'table' && (
              <div className="chips">
                {[[null, 'Whole house'], ...design.layout.floors.map((_, i) => [i, storeyName(i)])].map(([at, text]) => <button key={text} type="button" aria-pressed={floor === at} onClick={() => lift(at)}>{text}</button>)}
              </div>
            )}
            <div className="modes">{SIZES.map(([id, text]) => <button key={id} type="button" aria-pressed={size === id} onClick={() => resize(id)}>{text}</button>)}</div>
          </div>
        </div>, document.body)}
    </div>
  )
}

// The code to scan, and what the phone will ask
function Code({ url, onClose }) {
  const { data, size } = encode(url, { ecc: 'L', border: 0 })
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return (
    <div className="code">
      <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label="QR code with the address for your phone"><path d={path} /></svg>
      <ol>
        <li>Connect your phone to the same Wi-Fi as this computer.</li>
        <li>Scan the code with its camera and open the link.</li>
        <li>The phone warns that the connection isn’t private, because this computer signs it by itself. If the address starts with {new URL(url).hostname}, that is this computer: choose “Advanced”, then “Proceed”.</li>
      </ol>
      <p className="muted">Changes you make here also appear on the phone. If Windows asks about Node.js, allow private networks. Only a phone with this code gets in.</p>
      <button type="button" className="link" onClick={onClose}>Disconnect the phone</button>
    </div>
  )
}

// iPhones open a file in their own AR viewer. It has to be ready before you tap.
function QuickLook({ design }) {
  const [link, setLink] = useState(null)
  const [size, setSize] = useState('table')
  useEffect(() => {
    let made = null
    let gone = false
    setLink(null)
    fileOf(design, 'usdz', size).then((file) => { if (!gone) setLink(made = URL.createObjectURL(file)) })
    return () => { gone = true; if (made) URL.revokeObjectURL(made) }
  }, [size])
  // The viewer only opens from a link that holds a picture and nothing else.
  const open = () => {
    const anchor = Object.assign(document.createElement('a'), { rel: 'ar', href: link, download: 'house.usdz' })
    anchor.append(document.createElement('img'))
    anchor.click()
  }
  return (
    <>
      <p>Point your camera at a table, or at your plot, and your house stands there.</p>
      <Choice label="Size" value={size} options={SIZES} onChange={setSize} />
      <button type="button" className="solid full" disabled={!link} onClick={open}><Icon name="ar" size={20} />{link ? 'Open the camera' : 'Preparing your house…'}</button>
    </>
  )
}
