import { useEffect, useState } from 'react'
import { call } from './call.js'
import { number, span } from './format.js'
import { Icon } from './icons.jsx'
import { photoOf } from './menu.js'
import { photoFile } from './photos.js'

const AREAS = { gulshan: 'Gulshan', dha: 'DHA', malir_cantt: 'Malir Cantt' }
const picture = (spec) => photoFile(photoOf(spec, 'architecture', spec.architecture, null, true))
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// Your own designs, kept in the database. `saved` is the one you are working on: { id, name, spec }.
export default function Saved({ spec, saved, onSaved, onOpen }) {
  const [list, setList] = useState(null)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [asked, setAsked] = useState({}) // { id, what }: the card that shows its name field or its delete question
  const changed = saved && !same(saved.spec, spec)
  const usual = `${spec.use === 'house' ? 'House' : 'Building'} in ${AREAS[spec.area]}`

  const load = async () => setList(await call('/designs'))
  // Does some work with the server, then shows the list as it is now
  async function run(work) {
    setBusy(true)
    setProblem('')
    try {
      await work?.()
      await load()
    } catch (error) {
      setProblem(error.message)
    }
    setAsked({})
    setBusy(false)
  }
  useEffect(() => { run() }, [])

  const save = () => run(async () => {
    const row = await call(`/designs/${saved.id}`, 'PUT', { spec, picture: await picture(spec) })
    onSaved({ id: row.id, name: row.name, spec })
  })
  const saveNew = () => run(async () => {
    const row = await call('/designs', 'POST', { name: name.trim() || usual, spec, picture: await picture(spec) })
    onSaved({ id: row.id, name: row.name, spec })
    setName('')
  })
  const open = (id) => run(async () => onOpen(await call(`/designs/${id}`)))
  const copy = ({ id, name: old }) => run(async () => {
    const { spec: theirs } = await call(`/designs/${id}`)
    await call('/designs', 'POST', { name: `${old.slice(0, 55)} copy`, spec: theirs, picture: await picture(theirs) })
  })
  const rename = (id, next) => run(async () => {
    const row = await call(`/designs/${id}`, 'PUT', { name: next })
    if (saved?.id === id) onSaved({ ...saved, name: row.name })
  })
  const remove = (id) => run(async () => {
    await call(`/designs/${id}`, 'DELETE')
    if (saved?.id === id) onSaved(null)
  })

  return (
    <>
      <section className="field">
        <h3>{saved ? saved.name : 'Save this design'}</h3>
        {saved && <p className="hint">{changed ? 'You’ve changed it since you saved it.' : 'Everything is saved.'}</p>}
        {changed && <button type="button" className="solid" disabled={busy} onClick={save}><Icon name="check" size={19} />Save changes</button>}
        {(!saved || changed) && (
          <div className="name">
            <input type="text" aria-label="Name" maxLength={60} placeholder={usual} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveNew() }} />
            <button type="button" className={saved ? 'soft' : 'solid'} disabled={busy} onClick={saveNew}>{saved ? 'Save as new' : 'Save'}</button>
          </div>
        )}
        {problem && <p className="oops" role="alert">{problem}</p>}
      </section>
      {list?.length === 0 && <p className="hint">Nothing saved yet. Give this design a name and it stays here, with its picture and cost.</p>}
      {list?.length > 0 && (
        <ul className="cards">
          {list.map((row) => (
            <li key={row.id} className={saved?.id === row.id ? 'card kept now' : 'card kept'}>
              <button type="button" className="look" disabled={busy} onClick={() => open(row.id)} aria-label={`Open ${row.name}`}>
                <span className="photo empty">{row.picture ? <img src={row.picture} alt="" /> : <Icon name="outside" size={26} />}</span>
              </button>
              {asked.id === row.id && asked.what === 'name' ? (
                <input type="text" className="caption" aria-label="New name" autoFocus maxLength={60} defaultValue={row.name} onFocus={(e) => e.target.select()}
                  onBlur={(e) => (e.target.value.trim() && e.target.value.trim() !== row.name ? rename(row.id, e.target.value) : setAsked({}))} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur() }} />
              ) : <span className="caption">{row.name}<small>{AREAS[row.area]}, {number(row.plot)} sq yd</small><small>{span(row.cost)}</small></span>}
              {asked.id === row.id && asked.what === 'delete' ? (
                <span className="acts ask">Delete it?<button type="button" className="link" onClick={() => remove(row.id)}>Yes</button><button type="button" className="link" onClick={() => setAsked({})}>No</button></span>
              ) : (
                <span className="acts">
                  <button type="button" className="round" aria-label={`Rename ${row.name}`} title="Rename" onClick={() => setAsked({ id: row.id, what: 'name' })}><Icon name="pencil" size={16} /></button>
                  <button type="button" className="round" aria-label={`Copy ${row.name}`} title="Copy" disabled={busy} onClick={() => copy(row)}><Icon name="copy" size={16} /></button>
                  <button type="button" className="round" aria-label={`Delete ${row.name}`} title="Delete" onClick={() => setAsked({ id: row.id, what: 'delete' })}><Icon name="bin" size={16} /></button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
