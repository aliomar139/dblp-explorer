import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { CompareChart, GrowthScatter, SmallMultiples } from './Charts'
import { YearChart } from './YearChart'

test('a venue without dated papers is identified instead of plotting zeroes', () => {
  const data = [{ venue: 'VLDB', year: 2020, count: 3 }]
  const html = renderToStaticMarkup(<CompareChart data={data} names={['VLDB', 'Other venue']} />)
  expect(html).toContain('Other venue has no dated papers')
  expect(html).toContain('Check the venue name or choose another venue.')
})

test('a missing year history for the open venue is independent of the comparison choice', () => {
  const data = [{ venue: 'VLDB', year: 2020, count: 3 }]
  const html = renderToStaticMarkup(<CompareChart data={data} names={['Open venue', 'VLDB']} />)
  expect(html).toContain('Open venue has no dated papers')
  expect(html).not.toContain('choose another venue')
})

test('the venue growth chart names both periods being compared', () => {
  const data = [{ id: 1, name: 'VLDB', historical_publications: 100, recent_publications: 150, growth_rate: 50 }]
  const html = renderToStaticMarkup(<GrowthScatter data={data} earlier="before 2016" recent="2016 to 2025" onSelect={() => {}} />)
  expect(html).toContain('role="group" aria-label="Papers per venue before 2016 compared with 2016 to 2025"')
})

test('each chart in a topic comparison names its own topic', () => {
  const groups = ['Networks', 'Databases'].map((name, id) => ({ id, name, points: [{ year: 2020, count: 3 }] }))
  const html = renderToStaticMarkup(<SmallMultiples groups={groups} from={2020} to={2021} onRemove={() => {}} />)
  for (const { name } of groups) {
    expect(html).toContain(`role="group" aria-label="Papers per year in ${name}"`)
  }
})

test('the chart switch names its next action without announcing a pressed state', () => {
  const modes = [{ id: 'count', label: 'Count', series: [{ key: 'count', label: 'Papers' }] }]
  const html = renderToStaticMarkup(<YearChart data={[{ year: 2020, count: 3 }]} modes={modes} caption="Papers" />)
  expect(html).toContain('Show table')
  expect(html).not.toMatch(/<button[^>]*aria-pressed[^>]*>Show table/)
})
