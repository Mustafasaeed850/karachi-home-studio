import { expect, test } from 'vitest'
import { inAYear, later, mark } from './Forecast.jsx'

const months = (value) => Array.from({ length: 24 }, (_, i) => (i === 11 ? value : 1))
const FORECAST = { until: '2026-11', ahead: { cost: months(1.06), low: months(0.98), high: months(1.25) } }

test('waiting a year costs what the forecast says, for this house', () => {
  const { when, more, total, between } = later([9e6, 11e6], 12, FORECAST)
  expect(when).toBe('November 2027')
  expect(more).toBeCloseTo(6e5)
  expect(total.map(Math.round)).toEqual([9_540_000, 11_660_000])
  expect(between.map(Math.round)).toEqual([-200_000, 2_500_000])
  expect(later([9e6, 11e6], 2, FORECAST).when).toBe('January 2027')
})

test('the costs beside the chart are short', () => {
  expect([5e5, 5e6, 1e7, 2.5e7, 1e8].map(mark)).toEqual(['5 lakh', '50 lakh', '1 crore', '2.5 crore', '10 crore'])
})

test('the chat tells the forecast in words, also when prices fall', () => {
  expect(inAYear([9e6, 11e6], FORECAST)).toBe('If you start in November 2027 instead of now, this house will probably cost about Rs 6.0 lakh more (6% more). It could also be anywhere from 2% less to 25% more.')
  expect(inAYear([9e6, 11e6], { ...FORECAST, ahead: { ...FORECAST.ahead, cost: months(0.95) } })).toMatch('about Rs 5.0 lakh less (5% less)')
})
