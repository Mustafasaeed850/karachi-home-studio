import { useEffect, useRef, useState } from 'react'
import { call } from './call.js'
import { inAYear, loadForecast } from './Forecast.jsx'
import { number, rupees, span } from './format.js'
import { Icon } from './icons.jsx'
import { inShort } from './photo.js'
import { allKinds, carryOut, inWords, wayOut, waysToSave } from './requests.js'

const SURE = 0.75 // below this the chat asks what you mean
const EXAMPLES = ['Add a home cinema', 'Blue kitchen walls', 'Lounge mein marble floor', '5 bedrooms aur 2 gariyan', 'Make it cheaper', 'Show me the roof']
const examples = () => EXAMPLES.map((text) => ({ label: text, text }))
const SAY = {
  hello: () => ({ say: 'Hello! Tell me what to change, in English or Roman Urdu. For example:', offers: examples() }),
  thanks: () => ({ say: 'You’re welcome!' }),
  help: () => ({ say: 'Ask for rooms, sizes, colours, materials, furniture, roofs or whole designs. For example:', offers: examples() }),
  none: () => ({ say: 'Sorry, that’s not something I can change. These work:', offers: examples() }),
  script: () => ({ say: 'I can’t read Urdu letters yet. Please write it in Roman Urdu or English. For example:', offers: examples() }),
  restart: () => ({ say: 'Start again from the first design? You can’t undo that.', offers: [{ label: 'Yes, start again', act: 'restart' }] }),
  undo: () => ({ say: 'Back to how it was.', act: 'undo' }),
  save: () => ({ say: 'Give it a name to keep it.', act: 'save' }),
  ar: () => ({ say: 'Here is your house in the camera.', act: 'ar' }),
  photo: () => ({ say: 'Choose a photo of a house you like, and I’ll build yours like it.', act: 'photo' }),
}
const withWaysOut = (news, state) => {
  const offers = news.map(wayOut).filter(Boolean).map((request) => ({ label: inWords([request], state), requests: [request] }))
  return { news, ...(offers.length && { offers }) }
}
const middle = ([low, high]) => (low + high) / 2
const textOf = ({ say, done = [], sorry = [] }) => [...done, say, ...sorry].filter(Boolean).join('\n')

// Changes the house by chat. `state` is what carryOut needs, `design` the reply of the design service for it.
export default function Chat({ state, design, canUndo, onChange, onSee, onAct, onPhoto, onClose, narrow }) {
  const [talk, setTalk] = useState([]) // { key, id, text, picture, busy, say, done, sorry, difference, news, offers, others, after }
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const box = useRef(null)
  const field = useRef(null)
  const now = useRef(null)
  const last = useRef(null) // the thing changed last, for "make it blue"
  now.current = { state: { ...state, last: state.last ?? last.current }, design }

  useEffect(() => {
    call('/chat').then((old) => setTalk((talk) => [...old.map((m) => ({ key: m.id, text: m.text, say: m.reply, past: true })), ...talk.filter((m) => !m.past)]), () => {}) // without the database there is no history
    if (!narrow) field.current.focus()
  }, [])
  useEffect(() => { box.current.scrollTo({ top: box.current.scrollHeight, behavior: talk.at(-1)?.past ? 'instant' : 'smooth' }) }, [talk])

  const update = (key, changes) => setTalk((all) => all.map((m) => (m.key === key ? { ...m, busy: false, ...changes } : m)))
  const remember = (id, answer, outcome, meant) => { if (id) call(`/chat/${id}`, 'PATCH', { reply: textOf(answer), outcome, ...(meant && { meant }) }).catch(() => {}) }

  // Changes the design if the service can plan it. Otherwise it says why, and offers what does work.
  async function apply({ spec, done, sorry, see }) {
    const { design: before } = now.current
    try {
      const next = await call('/design', 'POST', spec)
      onSee(see, true)
      onChange(spec)
      const difference = middle(next.cost.total) - middle(before.cost.total)
      const fits = !difference && next.layout.rooms.length > before.layout.rooms.length
      const news = next.notices.filter((text) => !before.notices.includes(text))
      return { done, sorry, after: spec, say: fits ? 'It fits in the space there is, so the cost stays the same.' : undefined, difference, ...withWaysOut(news, { ...now.current.state, spec, layout: next.layout }), outcome: 'done' }
    } catch (error) {
      if (!error.fix) throw error
      return { done: [], sorry: [error.message], offers: [{ label: error.fix_label, change: { spec: { ...spec, ...error.fix }, done, sorry, see } }], outcome: 'refused' }
    }
  }
  async function savings() {
    const { state, design: before } = now.current
    const tried = await Promise.all(waysToSave(state).map(async (requests) => {
      const { spec } = carryOut(requests, state)
      const next = await call('/design', 'POST', spec).catch(() => null)
      return next && { requests, saves: middle(before.cost.total) - middle(next.cost.total) }
    }))
    const best = tried.filter((way) => way?.saves > 50_000).sort((a, b) => b.saves - a.saves).slice(0, 5)
    if (!best.length) return { say: 'I can’t find anything that saves money without changing the plan.' }
    return { say: 'These would lower the construction cost:', offers: best.map(({ requests, saves }) => ({ label: `${inWords(requests, state)}. Saves about ${rupees(saves)}`, requests })), outcome: 'asked' }
  }
  async function carry(requests) {
    const { state, design: { cost, layout, notices } } = now.current
    const result = carryOut(requests, state)
    last.current = result.last
    let answer = { done: result.done, sorry: result.sorry, outcome: result.done.length ? 'done' : 'refused' }
    if (JSON.stringify(result.spec) !== JSON.stringify(state.spec)) answer = await apply(result)
    else {
      // It is there already. A notice tells why it may not be drawn.
      const words = result.done.join(' ').toLowerCase().match(/[a-z]{4,}/g) ?? []
      answer = { ...answer, ...withWaysOut(notices.filter((text) => wayOut(text) && words.some((word) => text.toLowerCase().includes(word))), state) }
      if (result.see) onSee(result.see, false)
    }
    if (result.offer.length) answer.offers = [...(answer.offers ?? []), ...result.offer.map((request) => ({ label: inWords([request], state), requests: [request] }))]
    for (const [act, ...rest] of result.acts) {
      const more = act === 'cheaper' ? await savings() : act === 'cost' ? { say: `${span(cost.total)} for ${number(layout.covered_sqft)} sq ft. The details are open.`, act } : act === 'forecast' ? { say: inAYear(cost.total, await loadForecast()), offers: [{ label: 'Show the chart', act: 'cost' }] } : SAY[act]?.() ?? { act }
      if (more.act) onAct([more.act, ...rest])
      answer = { ...answer, ...more, outcome: more.outcome ?? 'done' }
    }
    return answer
  }

  // `work` finds the answer for a new line in the talk
  async function answer(text, work, picture) {
    const key = crypto.randomUUID()
    setTalk((all) => [...all.map((m) => (m.offers ? { ...m, offers: null } : m)), { key, text, picture, busy: true }])
    setBusy(true)
    try {
      const { id, meant, ...found } = await work()
      update(key, { id, ...found })
      remember(id, found, found.outcome, meant)
    } catch (error) {
      update(key, { sorry: [error.message] })
    }
    setBusy(false)
  }
  const send = (text) => answer(text, async () => {
    const { id, requests, sure, others } = await call('/chat', 'POST', { text })
    const { state } = now.current
    if (requests[0].do === 'none' && /[\u0600-\u06ff]/.test(text)) return { id, ...SAY.script(), outcome: 'refused' }
    if (sure >= SURE) return { id, others, ...(await carry(requests)) }
    const seen = new Set()
    const offers = [{ requests }, ...others].map((o) => ({ label: inWords(o.requests, state), requests: o.requests, meansIt: id })).filter(({ label, requests: [first] }) => first.do !== 'none' && !seen.has(label) && seen.add(label))
    if (!offers.length) return { id, ...SAY.none(), outcome: 'asked' }
    const all = allKinds(offers.map((o) => o.requests))
    return { id, outcome: 'asked', say: all ? 'Which one?' : 'I’m not sure I understood. Did you mean:', offers: [...offers, all ? { label: 'Show me all', requests: all } : { label: 'Something else', act: 'help' }] }
  })
  const sendPhoto = (file) => answer('A photo', async () => {
    const { seen, spec } = await onPhoto(file)
    if (seen.house < 0.5) return { say: 'I can’t see a house from outside in this photo. One that shows the whole front works best.' }
    const found = await apply({ spec, done: inShort(seen), sorry: [], see: () => ({ mode: 'outside', floor: 0 }) })
    return { ...found, offers: [...(found.offers ?? []), { label: 'Change what I saw', act: 'photo' }] }
  }, URL.createObjectURL(file))
  const paste = (e) => {
    const file = [...e.clipboardData.files].find(({ type }) => type.startsWith('image/'))
    if (file && !busy) { e.preventDefault(); e.stopPropagation(); sendPhoto(file) }
  }
  const choose = ({ label, text, requests, change, act, meansIt }) => {
    if (text) send(text)
    else answer(label, async () => (act === 'help' ? SAY.help() : act ? (onAct([act]), { say: 'Done.' }) : change ? await apply(change) : { id: meansIt, meant: meansIt && requests, ...(await carry(requests)) }))
  }
  function takeBack({ key, id, others = [], ...found }) {
    onAct(['undo'])
    const offers = others.map(({ requests }) => ({ label: inWords(requests, now.current.state), requests, meansIt: id }))
    update(key, { after: null, undone: true, ...(offers.length && { offers }) })
    remember(id, found, 'undone')
  }

  return (
    <section className="chat" aria-label="Chat">
      <header>
        <h2>What should change?</h2>
        {talk.length > 0 && <button type="button" className="round" aria-label="Clear the chat" title="Clear the chat" onClick={() => { setTalk([]); call('/chat', 'DELETE').catch(() => {}) }}><Icon name="bin" size={17} /></button>}
        <button type="button" className="round" aria-label="How good is the AI?" title="How good is the AI?" onClick={() => onAct(['models'])}><Icon name="about" size={18} /></button>
        <button type="button" className="round" aria-label="Close the chat" onClick={onClose}><Icon name="close" size={16} /></button>
      </header>
      <div className="talk" aria-live="polite" ref={box}>
        {!talk.length && <Answer say="Write it like you would say it, in English or Roman Urdu. For example:" offers={examples()} onChoose={choose} />}
        {talk.map(({ key, text, picture, ...found }) => (
          <div key={key} className="turn">
            {picture ? <img className="said" src={picture} alt="Your photo" /> : <p className="said">{text}</p>}
            {found.busy ? <p className="answer thinking" aria-label="Thinking"><i /><i /><i /></p> : <Answer {...found} waiting={busy} onChoose={choose} onUndo={canUndo && found.after === state.spec ? () => takeBack({ key, ...found }) : null} />}
          </div>
        ))}
      </div>
      <form className="say" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) { send(text.trim()); setText('') } }}>
        <label className="round attach" title="Build it like a photo">
          <input type="file" accept="image/*" aria-label="Send a photo of a house" disabled={busy} onChange={(e) => { if (e.target.files[0]) sendPhoto(e.target.files[0]); e.target.value = '' }} />
          <Icon name="photo" size={20} />
        </label>
        <input ref={field} type="text" aria-label="Your message" placeholder="Add a gym, bigger windows…" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} onPaste={paste} />
        <button type="submit" className="round" aria-label="Send" disabled={!text.trim() || busy}><Icon name="up" size={19} /></button>
      </form>
    </section>
  )
}

function Answer({ say, done = [], sorry = [], difference = 0, news = [], offers, undone, waiting, onChoose, onUndo }) {
  return (
    <div className="answer">
      {done.length > 0 && <ul className={undone ? 'undone' : undefined}>{done.map((text) => <li key={text}><Icon name="check" size={16} />{text}</li>)}</ul>}
      {say && <p>{say}</p>}
      {sorry.map((text) => <p key={text}>{text}</p>)}
      {Math.abs(difference) > 1000 && !undone && <p className={difference > 0 ? 'more' : 'less'}>About {rupees(Math.abs(difference))} {difference > 0 ? 'more' : 'less'}</p>}
      {!undone && news.map((text) => <p key={text} className="muted">{text}</p>)}
      {undone && <p>Taken back.{offers ? ' Did you mean:' : ''}</p>}
      {offers && <div className="offers">{offers.map((offer) => <button key={offer.label} type="button" disabled={waiting} onClick={() => onChoose(offer)}>{offer.label}</button>)}</div>}
      {onUndo && <button type="button" className="link" onClick={onUndo}><Icon name="undo" size={16} />Undo</button>}
    </div>
  )
}
