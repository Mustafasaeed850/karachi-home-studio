import { useEffect, useState } from 'react'
import { call } from './call.js'
import { number } from './format.js'
import { Icon } from './icons.jsx'
import { NAMES } from './photo.js'

const percent = (share) => `${Math.round(share * 100)}%`
const day = (date) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const time = (ms) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`)
const times = (n, one, many = `${one}s`) => `${number(n)} ${n === 1 ? one : many}`

// What each model does, how good it was on things it had never seen, and how it does in real use
const MODELS = [
  {
    id: 'photo', icon: 'photo', name: 'Photos', does: 'Sees the style, roof, walls and storeys of a house in a photo.',
    score: ({ test }) => percent(test), scored: ({ test_photos: n }) => `of what it says is right, tested on ${n} photos of houses it had never seen`,
    parts: ({ fields_right: fields }) => Object.entries(fields).map(([field, right]) => [NAMES[field], right]),
    learned: ({ training_photos: photos, training_pictures: pictures }) => `Learned from ${number(photos)} photos${pictures ? ` and ${number(pictures)} pictures of our own 3D houses` : ''}, on top of Google’s SigLIP.`,
    use: ({ count, houses, kept, corrected, ms }) => `${times(count, 'photo')}, ${times(houses, 'house')} among them. ${corrected ? `You changed ${percent(1 - kept)} of what it saw.` : 'You kept everything it saw.'} Takes about ${time(ms)}.`,
  },
  {
    id: 'chat', icon: 'chat', name: 'Chat', does: 'Turns a message in English or Roman Urdu into changes to your house.',
    score: ({ right }) => percent(right), scored: ({ test_messages: n }) => `of ${n} test messages understood completely`,
    parts: ({ test, outside }) => [['Messages written for this test', test], ['Messages another AI wrote', outside]],
    learned: ({ training_messages: n, parameters, corrections }) => `Built for this page from the ground up: ${(parameters / 1e6).toFixed(1)} million numbers, learned from ${number(n)} made-up messages${corrections ? ' and the ones you corrected' : ''}.`,
    use: ({ count, kept, asked, corrected, ms }) => `${times(count, 'message')}. ${kept === null ? '' : `${percent(kept)} of the changes were kept. `}${asked ? `It asked back ${percent(asked)} of the time. ` : ''}${corrected ? `You corrected it ${times(corrected, 'time')}. ` : ''}Answers in about ${time(ms)}.`,
  },
  {
    id: 'forecast', icon: 'forecast', name: 'Prices', does: 'Says what building will probably cost in the next two years.',
    score: ({ wrong }) => `${(100 * wrong.Average[1]).toFixed(1)}%`, scored: ({ wrong, tested_months: n }) => `off a year ahead on average, tested on ${n} past months. Expecting no change was off by ${(100 * wrong['No change'][1]).toFixed(1)}%`,
    learned: ({ until }) => `Learned from official prices until ${new Date(until).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}. It is the average of four methods.`,
  },
]

export default function Models() {
  const [all, setAll] = useState(null)
  const [problem, setProblem] = useState('')
  useEffect(() => { call('/models').then(setAll, (error) => setProblem(error.message)) }, [])
  if (problem) return <p className="oops">{problem}</p>
  if (!all) return null
  return (
    <div className="models">
      <p>Three models that were trained for this project do the thinking. They run on this computer, so nothing you write or show leaves it.</p>
      {MODELS.filter(({ id }) => all.models[id]).map((model) => <Model key={model.id} {...model} card={all.models[model.id]} used={all.use?.[model.id]} days={all.use?.days} />)}
    </div>
  )
}

/** Whether a model is clearly less sure in real use than in its test: then it meets things that it hasn't learned */
export const doubts = (card, used) => used?.count >= 20 && used.sure < card.sure - 0.1

function Model({ id, icon, name, does, score, scored, parts, learned, use, card, used, days }) {
  const better = id === 'forecast' ? 'Off by' : 'Right'
  return (
    <section className="model">
      <h3><Icon name={icon} size={20} />{name}</h3>
      <p>{does}</p>
      <p className="score"><b>{score(card)}</b><span>{scored(card)}.</span></p>
      {parts && (
        <table>
          <tbody>{parts(card).map(([part, right]) => <tr key={part}><td>{part}</td><td className="meter" style={{ '--part': percent(right) }} /><td>{percent(right)}</td></tr>)}</tbody>
        </table>
      )}
      <p className="muted">{learned(card)}</p>
      {use && <p className="used"><b>Last {days ?? 30} days</b> {used ? use(used) : 'Not used yet.'}</p>}
      {doubts(card, used) && <p className="oops">It was less sure of these than of its test, so they are probably unlike what it learned from. It’s time to teach it more.</p>}
      <details>
        <summary>Version {card.version}, trained on {day(card.trained)}</summary>
        <table>
          <thead><tr><th>Version</th><th>Trained</th><th>{better}</th><th>Went live</th></tr></thead>
          <tbody>{card.history.map(({ version, date, score: right, gate, live }) => <tr key={version}><td>{version}</td><td>{day(date)}</td><td>{right === null ? '' : `${(100 * right).toFixed(1)}%`}</td><td>{live ? 'Now' : gate === 'passed' ? 'Before' : 'No, not better'}</td></tr>)}</tbody>
        </table>
        <p className="muted">A new version only goes live when it does at least as well on the test as the one before.</p>
      </details>
    </section>
  )
}
