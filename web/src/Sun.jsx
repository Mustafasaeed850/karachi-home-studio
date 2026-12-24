import { useEffect, useState } from 'react'
import { Icon } from './icons.jsx'
import { sunAt, sunnySides } from './sunlight.js'

const [FIRST, LAST] = [5.5, 22]
// Start when the sun is on the front of the house.
export const STARTS = { north: { hour: 18.25, season: 'june' }, east: { hour: 8, season: 'december' }, south: { hour: 16.75, season: 'december' }, west: { hour: 17, season: 'december' } }
const clock = (hour) => {
  const minutes = Math.round(hour * 12) * 5
  const h = Math.floor(minutes / 60)
  return `${((h + 11) % 12) + 1}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

// Moves the sun through a day in June or December. `sun` is { hour, season }.
export default function Sun({ sun, facing, onChange }) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return undefined
    let before = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const hours = Math.min((now - before) / 1000, 0.1) // one hour of the day takes a second
      before = now
      onChange((old) => ({ ...old, hour: Math.min(old.hour + hours, LAST) }))
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])
  useEffect(() => { if (sun.hour >= LAST) setPlaying(false) }, [sun.hour])
  const play = () => {
    if (sun.hour >= LAST) onChange({ ...sun, hour: FIRST })
    setPlaying(!playing)
  }

  const way = sunAt(sun, facing)
  const sides = sunnySides(way)
  const news = way.y < 0.02 ? 'The sun is down' : sides.length ? `Sun on the ${sides.join(' and the ')}` : 'The sun is straight above'
  return (
    <div className="sun-row" role="group" aria-label="The sun through the day">
      <button type="button" className="round" aria-label={playing ? 'Stop' : 'Play the whole day'} title={playing ? 'Stop' : 'Play the whole day'} onClick={play}><Icon name={playing ? 'pause' : 'play'} size={18} /></button>
      <label>
        <span><b>{clock(sun.hour)}</b> {news}</span>
        <input type="range" min={FIRST} max={LAST} step={1 / 12} value={sun.hour} aria-label="Time of day" aria-valuetext={`${clock(sun.hour)}. ${news}`} onChange={(e) => { setPlaying(false); onChange({ ...sun, hour: Number(e.target.value) }) }} />
      </label>
      <span className="season">
        {[['june', 'June'], ['december', 'Dec']].map(([season, text]) => <button key={season} type="button" aria-pressed={sun.season === season} onClick={() => onChange({ ...sun, season })}>{text}</button>)}
      </span>
    </div>
  )
}
