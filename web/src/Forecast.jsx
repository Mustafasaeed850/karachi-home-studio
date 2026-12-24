import { useEffect, useRef, useState } from 'react'
import { call } from './call.js'
import { Choice } from './controls.jsx'
import { number, rupees, span } from './format.js'
import { Icon } from './icons.jsx'

const BACK = 60 // months of the past in the chart
const AHEAD = [[6, '6 months'], [12, '1 year'], [24, '2 years']]
const SHOWN = ['Bricks (1000)', 'Sand (100 cft)', 'Crush (100 cft)', 'Cement (50 kg bag)', 'Steel bars (tonne)', 'Mason (day)', 'Labourer (day)']
const NAMES = 'January February March April May June July August September October November December'.split(' ')
const percent = (factor) => `${Math.abs(Math.round((factor - 1) * 100))}%`

let asked = null
/** The price forecast that is live. It is asked for once. */
export const loadForecast = () => (asked ??= call('/forecast').catch((error) => { asked = null; throw error }))

const monthName = (from, plus) => {
  const count = +from.slice(0, 4) * 12 + +from.slice(5) - 1 + plus
  return `${NAMES[count % 12]} ${Math.floor(count / 12)}`
}
/** How much more this house will probably cost if work starts so many months later */
export function later([least, most], months, { until, ahead }) {
  const middle = (least + most) / 2
  const [factor, low, high] = [ahead.cost, ahead.low, ahead.high].map((all) => all[months - 1])
  return { when: monthName(until, months), factor, low, high, more: middle * (factor - 1), total: [least * factor, most * factor], between: [middle * (low - 1), middle * (high - 1)] }
}
const change = (factor) => (factor >= 1 ? `${percent(factor)} more` : `${percent(factor)} less`)
/** The forecast for a year from now, in words for the chat */
export function inAYear(total, forecast) {
  const { factor, low, high, more, when } = later(total, 12, forecast)
  return `If you start in ${when} instead of now, this house will probably cost about ${rupees(Math.abs(more))} ${more >= 0 ? 'more' : 'less'} (${change(factor)}). It could also be anywhere from ${change(low)} to ${change(high)}.`
}

export default function Forecast({ total, onHow }) {
  const [forecast, setForecast] = useState(null)
  const [months, setMonths] = useState(12)
  useEffect(() => { loadForecast().then(setForecast, () => {}) }, [])
  if (!forecast) return null
  const { until, wrong, karachi, sources, tested_months: tested } = forecast
  const { when, factor, low, high, more, total: then } = later(total, months, forecast)
  const last = karachi.months.length - 1
  const moves = SHOWN.map((name) => [name, karachi.prices[name]]).filter(([, prices]) => prices?.[last - 12])
  return (
    <section className="forecast" aria-label="If you wait">
      <Choice label="If you wait" value={months} options={AHEAD} onChange={setMonths} />
      <p className="later"><b>About {rupees(Math.abs(more))} {more >= 0 ? 'more' : 'less'}</b> {span(then)} in {when}. That is {change(factor)}, but it could be anywhere from {change(low)} to {change(high)}.</p>
      <Chart total={total} months={months} forecast={forecast} />
      <p className="muted">What this house would have cost, and what is likely next. Tested on {tested} past months: a year ahead, the forecast was off by {(100 * wrong.Average[1]).toFixed(0)}% on average. The shaded part is where 8 of 10 of those results ended, but new prices can well end up outside it.</p>
      <button type="button" className="link" onClick={onHow}><Icon name="about" size={17} />How good is the AI?</button>
      <h3>Karachi prices in the last year</h3>
      <table>
        <thead><tr><th>Price of</th><th>Now</th><th>Change</th></tr></thead>
        <tbody>
          {moves.map(([name, prices]) => {
            const moved = prices[last] / prices[last - 12]
            return <tr key={name}><td>{name}</td><td>Rs {number(prices[last])}</td><td>{Math.round((moved - 1) * 100) ? `${moved > 1 ? '+' : '−'}${percent(moved)}` : 'Same'}</td></tr>
          })}
        </tbody>
      </table>
      <p className="muted">Official prices up to {monthName(until, 0)}: <a href={sources[0].url} target="_blank" rel="noreferrer">Pakistan Bureau of Statistics</a>.</p>
    </section>
  )
}

const WIDE = 300
const HIGH = 168
const LEFT = 46 // the costs stand before the lines
const RIGHT = 296
const TOP = 20
const BOTTOM = 146
/** A round cost beside the chart: 50 lakh, 2.5 crore */
export const mark = (cost) => (cost < 1e7 ? `${cost / 1e5} lakh` : `${cost / 1e7} crore`)

// The cost of this house over the years. Pointing at a month, or the arrow keys, tell the cost in that month.
function Chart({ total, months, forecast: { until, history, ahead } }) {
  const [at, setAt] = useState(null)
  const box = useRef(null)
  const middle = (total[0] + total[1]) / 2
  const past = history.cost.slice(-BACK - 1).map((f) => f * middle)
  const next = [middle, ...ahead.cost.map((f) => f * middle)]
  const low = [middle, ...ahead.low.map((f) => f * middle)]
  const high = [middle, ...ahead.high.map((f) => f * middle)]
  const end = ahead.cost.length

  const top = Math.max(...high)
  const step = [1, 2, 2.5, 5, 10].map((n) => n * 10 ** Math.floor(Math.log10(top / 3))).find((n) => top / n <= 4)
  const ticks = Array.from({ length: Math.floor(top / step) }, (_, i) => (i + 1) * step)
  const x = (month) => LEFT + ((month + BACK) / (BACK + end)) * (RIGHT - LEFT)
  const y = (cost) => BOTTOM - (cost / Math.max(top, ticks.at(-1))) * (BOTTOM - TOP)
  const line = (costs, from) => costs.map((cost, i) => `${x(from + i).toFixed(1)},${y(cost).toFixed(1)}`)
  const costAt = (month) => (month <= 0 ? past[month + BACK] : next[month])
  const years = Array.from({ length: 8 }, (_, i) => +until.slice(0, 4) - 5 + i).map((year) => [year, (year - +until.slice(0, 4)) * 12 + 1 - +until.slice(5)]).filter(([, month]) => month > -BACK && month < end - 6)

  const shown = at ?? months
  const inside = (month) => Math.min(end, Math.max(-BACK, month))
  const aim = (e) => {
    const { left, width } = box.current.getBoundingClientRect()
    const share = (((e.clientX - left) / width) * WIDE - LEFT) / (RIGHT - LEFT)
    setAt(inside(Math.round(share * (BACK + end)) - BACK))
  }
  const press = (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: 12, PageDown: -12 }[e.key]
    if (by) { e.preventDefault(); setAt(inside(shown + by)) }
  }
  const words = `${monthName(until, shown)}: ${shown > 0 ? 'about ' : ''}${rupees(costAt(shown))}`
  return (
    <figure className="chart">
      <figcaption aria-live="polite">{words}</figcaption>
      <svg viewBox={`0 0 ${WIDE} ${HIGH}`} ref={box} role="slider" tabIndex={0} aria-label="Cost of this house by month" aria-valuemin={-BACK} aria-valuemax={end} aria-valuenow={shown} aria-valuetext={shown > 0 ? `${words}, or ${span([low[shown], high[shown]])}` : words}
        onPointerMove={aim} onPointerDown={aim} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={press}>
        {ticks.map((cost) => <g key={cost}><line className="grid" x1={LEFT} x2={RIGHT} y1={y(cost)} y2={y(cost)} /><text x={LEFT - 6} y={y(cost) + 3.5} textAnchor="end">{mark(cost)}</text></g>)}
        <line className="grid" x1={LEFT} x2={RIGHT} y1={BOTTOM} y2={BOTTOM} />
        {years.map(([year, month]) => <text key={year} x={x(month)} y={HIGH - 6} textAnchor="middle">{year}</text>)}
        <polygon className="range" points={[...line(high, 0), ...line(low, 0).reverse()].join(' ')} />
        <line className="now" x1={x(0)} x2={x(0)} y1={TOP - 6} y2={BOTTOM} />
        <text className="strong" x={x(0) - 5} y={TOP + 2} textAnchor="end">Now</text>
        <polyline className="past" points={line(past, -BACK).join(' ')} />
        <polyline className="next" points={line(next, 0).join(' ')} />
        <line className="aim" x1={x(shown)} x2={x(shown)} y1={TOP - 6} y2={BOTTOM} />
        <circle cx={x(shown)} cy={y(costAt(shown))} r="5" />
      </svg>
    </figure>
  )
}
