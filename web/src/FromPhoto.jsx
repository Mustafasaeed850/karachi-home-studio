import { useEffect, useState } from 'react'
import { call } from './call.js'
import { Choice, Colours } from './controls.jsx'
import { Icon } from './icons.jsx'
import { NAMES, rowsOf, wallColours } from './photo.js'

// Your house, built like one in a photo. `photo` is what the model saw in it, or { picture, busy } or { picture, problem }.
export default function FromPhoto({ photo, spec, most, onFile, onUse, onChoose, onForget, onHow }) {
  const [over, setOver] = useState(false) // a picture is being dragged over the page
  const [wrong, setWrong] = useState(false) // what came in wasn't a picture
  const [earlier, setEarlier] = useState([])

  useEffect(() => { call('/photos').then(setEarlier, () => {}) }, [photo?.id]) // without the database there are none
  const take = (files) => {
    const file = [...files].find(({ type }) => type.startsWith('image/'))
    setWrong(!file)
    if (file) onFile(file)
  }
  useEffect(() => {
    const paste = (e) => { if (e.clipboardData.files.length) { e.preventDefault(); take(e.clipboardData.files) } }
    addEventListener('paste', paste)
    return () => removeEventListener('paste', paste)
  }, [onFile])

  const seen = photo?.found
  const house = seen && (photo.house >= 0.5 || photo.anyway)
  const colours = house && wallColours(photo, spec)
  const others = earlier.filter(({ id }) => id !== photo?.id)
  return (
    <div className="from-photo" onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}>
      <div className="shown" aria-live="polite">
        {photo?.picture && <figure className={photo.busy ? 'shot busy' : 'shot'}><img src={photo.picture} alt="Your photo" /></figure>}
        {photo?.busy && <p className="muted">Looking at the house…</p>}
        {photo?.problem && <p className="oops">{photo.problem}</p>}
        {wrong && <p className="oops">That isn’t a picture. On a website, right-click the picture, choose “Copy image”, then press Ctrl+V here.</p>}
        {seen && !house && <p className="oops">I can’t see a house from outside in this photo. One that shows the whole front works best.</p>}
      </div>
      {!photo?.busy && (
        <label className={`${seen ? 'drop again' : 'drop'}${over ? ' over' : ''}`}>
          <input type="file" accept="image/*" onChange={(e) => { take(e.target.files); e.target.value = '' }} />
          <Icon name="photo" size={seen ? 20 : 34} />
          {seen ? 'Use another photo' : <><b>Choose a photo of a house</b><small>or drop it here, or paste it with Ctrl+V</small></>}
        </label>
      )}
      {!seen && <p className="hint">Your house gets the same style, storeys, roof, walls and entrance. The photo stays on this computer.</p>}
      {seen && !house && <button type="button" className="link" onClick={() => onUse({ ...photo, anyway: true })}>Use it anyway</button>}

      {house && (
        <>
          <h3>What I see</h3>
          {rowsOf(photo, spec).map(({ field, label, value, options, sure }) => {
            const [first] = photo.found[field]
            const hint = field === 'storeys' && first.value > most ? `The photo shows ${first.value}, your plot allows ${most}.` : sure || field in photo.chosen ? undefined : 'I’m not sure about this one.'
            return <Choice key={field} label={label} hint={hint} value={value} options={field === 'storeys' ? options.filter(([n]) => n <= most) : options} onChange={(next) => onChoose(field, next)} />
          })}
          {colours && <Colours label={NAMES.wall_colour} value={spec.wall_colour} options={colours} onChange={(next) => onChoose('wall_colour', next)} />}
        </>
      )}

      {seen && photo.id && <button type="button" className="link" onClick={() => call(`/photos/${photo.id}`, 'DELETE').then(onForget, () => {})}><Icon name="bin" size={17} />Delete this photo</button>}
      <button type="button" className="link" onClick={onHow}><Icon name="about" size={17} />How good is the AI?</button>

      {others.length > 0 && !photo?.busy && (
        <section className="field">
          <h3>Earlier photos</h3>
          <div className="shots">{others.map((row) => <button key={row.id} type="button" aria-label="Use this photo again" onClick={() => onUse(row)}><img src={row.picture} alt="" loading="lazy" /></button>)}</div>
        </section>
      )}
    </div>
  )
}
