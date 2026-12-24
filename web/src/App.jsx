import { useEffect, useMemo, useRef, useState } from 'react'
import { onPhone } from './Ar.jsx'
import { call } from './call.js'
import Chat from './Chat.jsx'
import { START } from './choices.js'
import Cost from './Cost.jsx'
import { EXTRAS, withCount } from './extras.js'
import { keyOf, storeyName } from './format.js'
import House3D from './House3D.jsx'
import { Icon } from './icons.jsx'
import Inside from './Inside.jsx'
import Materials from './Materials.jsx'
import { TRAYS, thingFor } from './menu.js'
import Outside from './Outside.jsx'
import { like, shrink } from './photo.js'
import Plan from './Plan.jsx'
import { limitOf } from './plot.js'
import { carryOut, inWords, wayOut } from './requests.js'
import Sizes from './Sizes.jsx'
import Sun, { STARTS } from './Sun.jsx'
import Tray from './Tray.jsx'
import { TryOut, keep, known, useTrial } from './trying.js'

const TABS = [['plan', 'Plan'], ['outside', 'Outside'], ['inside', 'Inside'], ['materials', 'Materials'], ['sizes', 'Sizes']]
const PAGES = { plan: Plan, outside: Outside, inside: Inside, materials: Materials, sizes: Sizes }
const HINTS = { outside: 'Tap any part of the house to change it', plan: 'Tap a room to step inside', walk: 'Tap anything to change it. Double-tap the floor to walk there' }
const OFFLINE = { message: 'The design service isn’t running. Start it, then try again.', offline: true }
const KEPT = 'karachi-home-studio'
const KEPT_AS = 'karachi-home-studio-saved' // the saved design you were working on
const PAGES_ONLY = ['add', 'houses', 'saved', 'ar', 'photo', 'models'] // trays that aren't about one thing in the house
const NARROW = '(max-width: 1100px)'
const MOUSE = matchMedia('(hover: hover)').matches

function kept() {
  try {
    const spec = JSON.parse(localStorage.getItem(KEPT))
    return spec?.version === START.version ? spec : START
  } catch {
    return START
  }
}

// Your choices, and the ones before them for Undo
function useChoices() {
  const [{ spec, past }, set] = useState(() => ({ spec: kept(), past: [] }))
  return {
    spec, past,
    // `update` is a function of the old choices, or the ones that change.
    change: (update) => set(({ spec: old, past: before }) => {
      const next = typeof update === 'function' ? update(old) : { ...old, ...update }
      return JSON.stringify(next) === JSON.stringify(old) ? { spec: old, past: before } : { spec: next, past: [...before.slice(-60), old] }
    }),
    undo: () => set(({ spec: old, past: before }) => (before.length ? { spec: before.at(-1), past: before.slice(0, -1) } : { spec: old, past: before })),
    replace: (next) => set({ spec: next, past: [] }),
  }
}

// How much more one design costs than another. Less than 5,000 rupees isn't worth telling.
const dearer = ({ cost: { total: now } }, { cost: { total: old } }) => {
  const more = (now[0] + now[1] - old[0] - old[1]) / 2
  return Math.abs(more) < 5000 ? 0 : more
}

// The design for these choices. The last one that works stays while a new one doesn't.
function useDesign(spec, onRefused) {
  const [state, setState] = useState({ design: null, error: null, difference: 0, news: [] })
  const [tries, setTries] = useState(0)
  useEffect(() => {
    const request = new AbortController()
    const choices = JSON.stringify(spec)
    const take = (body) => {
      keep(choices, body)
      localStorage.setItem(KEPT, choices)
      setState(({ design: old }) => ({
        design: body, error: null, difference: old ? dearer(body, old) : 0, news: old ? body.notices.filter((text) => !old.notices.includes(text)) : [],
      }))
    }
    if (known(choices)) { take(known(choices)); return undefined }
    const timer = setTimeout(async () => {
      try {
        const reply = await fetch('/api/design', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: choices, signal: request.signal })
        const body = await reply.json()
        if (reply.ok) take(body)
        else if (reply.status === 400) setState((old) => ({ ...old, error: body.detail, news: [] }))
        else if (reply.status === 422) onRefused()
        else throw new Error(body.error)
      } catch {
        if (!request.signal.aborted) setState((old) => ({ ...old, error: OFFLINE, news: [] }))
      }
    }, 60)
    return () => { clearTimeout(timer); request.abort() }
  }, [spec, tries])
  return { ...state, retry: () => setTries((n) => n + 1), quiet: () => setState((old) => ({ ...old, news: [] })) }
}

// Rooms come and go as the design changes, so fall back to one that exists.
function viewOf(place, layout) {
  if (!layout) return place
  const { floors, rooms, roof_terrace: roof } = layout
  if (place.mode !== 'outside' && place.floor === floors.length && roof) return { ...place, room: null }
  const floor = Math.min(place.floor, floors.length - 1)
  const here = rooms.filter((r) => r.floor === floor)
  const room = here.find((r) => keyOf(r) === place.room) ?? here.find((r) => ['lounge', 'shop', 'lobby'].includes(r.type)) ?? here[0]
  return { ...place, floor, room: room.id }
}
const sameRooms = ({ layout: a }, { layout: b }) => JSON.stringify([a.plot, a.floors, a.rooms.length]) === JSON.stringify([b.plot, b.floors, b.rooms.length])

function useNarrow() {
  const [narrow, setNarrow] = useState(() => matchMedia(NARROW).matches)
  useEffect(() => {
    const query = matchMedia(NARROW)
    const tell = () => setNarrow(query.matches)
    query.addEventListener('change', tell)
    return () => query.removeEventListener('change', tell)
  }, [])
  return narrow
}

export default function App() {
  const { spec, past, change, undo, replace } = useChoices()
  const { design, error, difference, news, retry, quiet } = useDesign(spec, () => replace(design ? design.spec : START))
  const [areas, setAreas] = useState(null)
  const [tab, setTab] = useState('plan') // null while the panel is hidden
  const [tray, setTray] = useState(null) // { id, room }: the thing whose choices are open
  const [scope, setScope] = useState('room')
  const [place, setPlace] = useState({ mode: 'outside', floor: 0, room: null, thing: null, time: 0 })
  const [costs, setCosts] = useState(false) // the details of the cost are open
  const [chat, setChat] = useState(false) // the chat is open
  const [told, setTold] = useState(null) // the last choices made by chat, which tells the news itself
  const [saved, setSaved] = useState(() => JSON.parse(localStorage.getItem(KEPT_AS))) // { id, name, spec }: the saved design you are working on
  const [photo, setPhoto] = useState(null) // the photo your house is built like (see FromPhoto.jsx)
  const [sun, setSun] = useState(null) // { hour, season } while you move the sun
  const [trial, setTrial] = useState(null) // { spec, kind }: choices you are only trying out
  const tried = useTrial(trial)
  const trying = useRef(null) // 'hover' or 'drag' while a choice runs only to try it out
  const leaving = useRef(0)
  const stage = useRef(null)
  const added = useRef(null) // what to show once its design is there
  const narrow = useNarrow()
  const layout = design?.layout

  useEffect(() => {
    if (!error?.offline || !areas) fetch('/api/areas').then((reply) => (reply.ok ? reply.json() : null)).then((all) => { if (all) setAreas(all) }, () => {})
  }, [error])

  useEffect(() => localStorage.setItem(KEPT_AS, JSON.stringify(saved)), [saved])
  const openSaved = ({ id, name, spec: theirs }) => {
    change(() => theirs)
    setSaved({ id, name, spec: theirs })
    go({ mode: 'outside', floor: 0, room: null })
  }

  // ---- where you are ----

  const go = (next) => setPlace((old) => ({ ...old, thing: null, ...next, time: performance.now() }))
  const view = useMemo(() => viewOf(place, layout), [place, layout])
  const roomOf = (id) => layout?.rooms.find((r) => r.id === id)
  const visit = (room, thing = null) => go({ mode: 'walk', floor: room.floor, room: keyOf(room), thing })

  // A phone that scanned the code starts with the design on the computer.
  useEffect(() => {
    if (onPhone) call('/phone').then(({ spec: theirs }) => { if (theirs) { replace(theirs); show('ar') } }, () => {})
  }, [])

  // Show what was just added
  useEffect(() => {
    if (!added.current || !layout) return
    const see = added.current(layout)
    added.current = null
    if (see) go({ room: null, ...see })
  }, [design])

  // ---- trying out ----

  // What the house and the cost show. Inside, other rooms would leave you standing in a wall, so there only the cost changes.
  const shown = tried?.design ?? design
  const pictured = view.mode === 'walk' && tried?.design && !sameRooms(shown, design) ? design : shown
  const seen = useMemo(() => viewOf(place, pictured?.layout), [place, pictured])
  const trialNote = trial && (trial.kind === 'before' ? 'How it was before your last change' : tried?.problem ?? (trial.kind === 'drag' ? 'Let go to keep it like this' : pictured === shown ? 'Just trying it out. Click to keep it' : 'This changes the rooms. Click to keep it'))
  // The pages change the design through this. What you only try out isn't kept.
  function decide(update) {
    if (!trying.current) return change(update)
    const next = typeof update === 'function' ? update(spec) : { ...spec, ...update }
    setTrial(JSON.stringify(next) === JSON.stringify(spec) ? null : { spec: next, kind: trying.current })
  }
  function tryOut(run, kind = 'hover') {
    clearTimeout(leaving.current)
    if (!run) leaving.current = setTimeout(() => setTrial(null), 120) // so that nothing flickers on the way to the next choice
    else {
      trying.current = kind
      run()
      trying.current = null
    }
  }
  const compare = (on) => setTrial(on && past.length ? { spec: past.at(-1), kind: 'before' } : null)
  // What you clicked stays in view until its design is there.
  useEffect(() => setTrial(null), [design, error, tab, tray])

  // ---- a photo of a house ----

  const most = areas && limitOf(areas[spec.area][spec.use], spec.plot.area_sqyd).max_storeys
  // The model looks at the picture. Returns what it saw.
  async function look(file) {
    const found = { mine: spec }
    setPhoto({ busy: true })
    try {
      found.picture = await shrink(file)
      setPhoto({ ...found, busy: true })
      Object.assign(found, await call('/photos', 'POST', { picture: found.picture }))
      setPhoto(found)
      return found
    } catch (error) {
      setPhoto({ ...found, problem: error.message })
      throw error
    }
  }
  function build(seen) {
    setPhoto(seen)
    change((old) => like(old, seen, most))
    go({ mode: 'outside', floor: 0, room: null })
  }
  const copy = {
    photo, most,
    onFile: (file) => look(file).then((seen) => { if (seen.house >= 0.5) build(seen) }, () => {}),
    onUse: (seen) => build({ mine: spec, ...seen }),
    onChoose: (field, value) => {
      const next = { ...photo, chosen: { ...photo.chosen, [field]: value } }
      setPhoto(next)
      change((old) => like(old, next, most))
      if (next.id) call(`/photos/${next.id}`, 'PATCH', { chosen: next.chosen }).catch(() => {})
    },
    onForget: () => setPhoto(null),
    onHow: () => show('models'),
  }

  // ---- the panel ----

  const room = tray?.room && layout?.rooms.find((r) => keyOf(r) === tray.room)
  const open = tray && (!tray.room || room) ? tray : null
  function show(id, at = null, move = true) {
    setTray({ id, room: at && keyOf(at), from: id === 'models' ? tray : null }) // back to the photo you came from
    setScope(id === 'theme' ? 'house' : 'room')
    setCosts(false)
    if (narrow) setChat(false) // the choices open where the chat is
    if (tab !== 'materials' && !PAGES_ONLY.includes(id)) setTab(at ? 'inside' : 'outside')
    const here = at && view.mode === 'walk' && view.room === at.id
    if (!move || PAGES_ONLY.includes(id) || (id === 'theme' && here)) return
    if (at) visit(at, thingFor(id))
    else go({ mode: 'outside', thing: thingFor(id) })
  }
  function turnTo(next) {
    const covered = narrow && chat
    setTray(null)
    setCosts(false)
    setTab(next === tab && !tray && !covered ? null : next)
    if (covered) setChat(false)
    if (next === 'outside' && place.mode !== 'outside') go({ mode: 'outside' })
    if (next === 'inside' && place.mode !== 'walk') go({ mode: 'walk' })
  }
  function pick({ thing, room: id }) {
    const at = roomOf(id)
    if (view.mode === 'plan') {
      if (at) visit(at)
    } else if (at) show(thing === 'room' ? 'theme' : thing === 'shape' ? 'bath' : thing, at, false)
    else if (TRAYS[thing]) show(thing, null, false)
  }
  const nameOf = ({ thing, room: id }) => {
    const at = roomOf(id)
    if (view.mode === 'plan') return at?.name
    return thing === 'room' ? 'Furniture and theme' : at && thing === 'shape' ? TRAYS.bath.name : TRAYS[thing]?.name
  }
  function add(id, count) {
    if (count && !trying.current) added.current = EXTRAS[id].see
    decide((old) => ({ ...old, ...withCount(old, id, count) }))
  }

  // ---- the chat ----

  function seeAfter(see, changed) {
    if (changed) added.current = see
    else if (see?.(layout)) go({ room: null, ...see(layout) })
  }
  function act([what, ...rest]) {
    if (what === 'undo') undo()
    if (what === 'restart') restart()
    if (what === 'cost') setCosts(true)
    if (what === 'frame') stage.current.frame(rest[0])
    if (what === 'turn' && (tab !== rest[0] || narrow)) turnTo(rest[0])
    if (what === 'save') show('saved')
    if (what === 'ar') show('ar')
    if (what === 'photo') show('photo')
    if (what === 'models') show('models')
    if (what === 'open') show(rest[0], layout.rooms.find((r) => keyOf(r) === rest[1]) ?? null)
  }

  useEffect(() => {
    const press = (e) => {
      if (e.key === 'Escape') { setTray(null); setCosts(false); setTrial(null) }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.target.matches('input[type="text"]')) { e.preventDefault(); undo() }
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [])
  // Short messages go away by themselves.
  useEffect(() => {
    if (!news.length) return undefined
    const timer = setTimeout(quiet, 9000)
    return () => clearTimeout(timer)
  }, [news])

  const Page = PAGES[tab]
  const fix = news.map(wayOut).find(Boolean)
  const cover = narrow ? { left: 0, right: 0, top: 58, bottom: 84 } : { left: tab || open ? 444 : 96, right: chat || costs ? 320 : 0, top: 64, bottom: 96 }
  const shared = { spec, layout: tab === 'sizes' ? shown?.layout : layout, areas, view, change: decide, add, open: show, visit, point: (thing, at) => stage.current?.point(thing, at) }
  const roomNow = view.mode === 'walk' ? view.room : null
  const state = { spec, layout, areas, mode: view.mode, room: roomNow && roomOf(roomNow), last: open && TRAYS[open.id].fields.length ? open : null }
  const restart = () => { replace(START); setSaved(null); go({ mode: 'outside', floor: 0, room: null }) }

  return (
    <div className={`${tab || open || costs || chat ? 'app' : 'app wide'}${chat ? ' chatting' : ''}${costs ? ' costing' : ''}`}>
      <main className="stage">
        <House3D ref={stage} design={pictured} trial={pictured !== design} view={seen} sun={view.mode === 'plan' ? null : sun} cover={cover} onPick={pick} nameOf={nameOf}
          onRoom={(id, floor) => {
            const at = pictured.layout.rooms.find((r) => r.id === id)
            setPlace((old) => ({ ...old, floor: floor ?? at.floor, room: at ? keyOf(at) : null, thing: null, time: floor === undefined ? old.time : performance.now() }))
          }} />
        {!design && !error && <p className="drawing">Drawing your house…</p>}

        <div className="bar">
          <div className="tools">
            <button type="button" className="round" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!past.length} onClick={undo}><Icon name="undo" size={19} /></button>
            <button type="button" className="round compare" aria-label="Hold to see how it was" title="Hold to see how it was before your last change" disabled={!past.length} aria-pressed={trial?.kind === 'before'} onContextMenu={(e) => e.preventDefault()}
              onPointerDown={() => compare(true)} onPointerUp={() => compare(false)} onPointerLeave={() => compare(false)} onPointerCancel={() => compare(false)}
              onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) compare(true) } }} onKeyUp={() => compare(false)} onBlur={() => compare(false)}><Icon name="before" size={20} /></button>
            <button type="button" className="round" aria-label="My designs" title="My designs" aria-pressed={open?.id === 'saved'} onClick={() => (open?.id === 'saved' ? setTray(null) : show('saved'))}><Icon name="saved" size={20} /></button>
            <button type="button" className="round" aria-label="See it in AR" title="See it in AR" aria-pressed={open?.id === 'ar'} onClick={() => (open?.id === 'ar' ? setTray(null) : show('ar'))}><Icon name="ar" size={21} /></button>
            {view.mode !== 'plan' && <button type="button" className="round" aria-label="Sun and evening light" title="Sun and evening light" aria-pressed={Boolean(sun)} onClick={() => setSun(sun ? null : STARTS[spec.facing])}><Icon name="sun" size={21} /></button>}
            {narrow && <button type="button" className="round talk-button" aria-label="Tell me what to change" title="Tell me what to change" aria-pressed={chat} onClick={() => setChat(!chat)}><Icon name="chat" size={20} /></button>}
          </div>
          <div className="modes" role="group" aria-label="View">
            {[['outside', 'Outside'], ['plan', 'Floor plan'], ['walk', 'Walk inside']].map(([mode, text]) => (
              <button key={mode} type="button" aria-pressed={view.mode === mode} onClick={() => go({ mode })}>{text}</button>
            ))}
          </div>
        </div>

        <div className="messages" aria-live="polite">
          {error && (
            <div className="message problem">
              <Icon name="alert" />
              <p>{error.message}{design && !error.offline && <small>The house below is your last design that works.</small>}</p>
              {error.fix && <button type="button" className="solid" onClick={() => change(error.fix)}>{error.fix_label}</button>}
              {error.offline && <button type="button" className="solid" onClick={retry}>Try again</button>}
            </div>
          )}
          {!error && news.length > 0 && told !== spec && (
            <div className="message">
              <Icon name="alert" />
              <div>{news.map((text) => <p key={text}>{text}</p>)}{fix && areas && <button type="button" className="link" onClick={() => change(() => carryOut([fix], state).spec)}>{inWords([fix], state)}</button>}</div>
              <button type="button" className="round" aria-label="Close" onClick={quiet}><Icon name="close" size={16} /></button>
            </div>
          )}
        </div>

        {layout && <Places layout={layout} view={view} go={go} visit={visit} onFrame={(angle) => stage.current.frame(angle)}>
          {trialNote && <p className="tip trying">{trialNote}</p>}
          {sun && view.mode !== 'plan' ? <Sun sun={sun} facing={shown.spec.facing} onChange={setSun} /> : !trialNote && <p className="tip">{MOUSE && (open ? TRAYS[open.id].fields.length : tab === 'plan') ? 'Rest the mouse on a choice to try it out' : HINTS[view.mode]}</p>}
        </Places>}
        {view.mode === 'walk' && <Pad walk={(way, on) => stage.current.walk(way, on)} />}
      </main>

      <nav className="rail" aria-label="What to change">
        <button type="button" className="plus" aria-pressed={open?.id === 'add'} onClick={() => (open?.id === 'add' ? setTray(null) : show('add'))}><i><Icon name="plus" size={26} /></i>Add</button>
        {TABS.map(([id, text]) => (
          <button key={id} type="button" className={id} aria-pressed={tab === id} onClick={() => turnTo(id)}><Icon name={id} />{text}</button>
        ))}
      </nav>

      <form className="panel" hidden={!tab && !open} onSubmit={(e) => e.preventDefault()}>
        <h1>Karachi Home Studio</h1>
        <TryOut value={tryOut}>
          {tab && layout && areas && <div className="scroll page" key={tab} inert={Boolean(open)}><Page {...shared} news={design.notices} cost={design.cost} onRestart={restart} /></div>}
          {open && layout && (
            <Tray key={open.id + open.room} id={open.id} room={room} design={design} spec={spec} layout={layout} scope={scope} getEye={() => (roomNow && view.room === room?.id ? stage.current.eye() : null)}
              onScope={setScope} onChange={decide} onAdd={add} onClose={() => setTray(open.from)} keep={{ saved, onSaved: setSaved, onOpen: openSaved }} copy={copy} />
          )}
        </TryOut>
      </form>

      <div className="side">
        {design && areas && <Cost design={shown} difference={trial && tried?.design ? dearer(shown, design) : difference} trial={Boolean(trial && tried?.design)} area={areas[shown.spec.area]} open={costs} onOpen={setCosts} onHow={() => show('models')} />}
        {design && areas && chat && (
          <Chat state={state} design={design} canUndo={past.length > 0} narrow={narrow}
            onChange={(next) => { setTold(next); change(() => next) }} onSee={seeAfter} onAct={act} onPhoto={async (file) => { const seen = await look(file); return { seen, spec: like(spec, seen, most) } }} onClose={() => setChat(false)} />
        )}
        {!narrow && !chat && <button type="button" className="solid talk-button" onClick={() => setChat(true)}><Icon name="chat" size={20} />Tell me what to change</button>}
      </div>
    </div>
  )
}

// Camera angles outside, floors and rooms inside
function Places({ layout, view, go, visit, onFrame, children }) {
  const { floors, rooms, roof_terrace: roof } = layout
  const names = [...floors.map((_, i) => storeyName(i)), ...(roof ? ['Roof'] : [])]
  return (
    <div className="places">
      <div className="chips">
        {view.mode === 'outside'
          ? [['corner', 'Corner'], ['front', 'Front'], ['back', 'Back'], ['top', 'From above']].map(([angle, text]) => <button key={angle} type="button" onClick={() => onFrame(angle)}>{text}</button>)
          : (
            <>
              <span className="floors">{names.map((name, i) => <button key={name} type="button" aria-pressed={view.floor === i} onClick={() => go({ floor: i, room: null })}>{name}</button>)}</span>
              {rooms.filter((r) => r.floor === view.floor && r.type !== 'passage').map((r) => (
                <button key={r.id} type="button" aria-pressed={view.mode === 'walk' && view.room === r.id} onClick={() => visit(r)}>{r.name}</button>
              ))}
            </>
          )}
      </div>
      {children}
    </div>
  )
}

// Walking with your thumb
function Pad({ walk }) {
  return (
    <div className="pad">
      {[['f', 'up', 'Forwards'], ['l', 'left', 'Turn left'], ['b', 'dive', 'Backwards'], ['r', 'right', 'Turn right']].map(([way, icon, text]) => (
        <button key={way} type="button" className={way} aria-label={text} onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); walk(way, true) }} onPointerUp={() => walk(way, false)} onPointerCancel={() => walk(way, false)}><Icon name={icon} /></button>
      ))}
    </div>
  )
}
