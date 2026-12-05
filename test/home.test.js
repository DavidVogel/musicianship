import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { homeHtml, planned } from '../public/home.js'
import { units } from '../public/units.js'

const button = (action, label) => `<button data-action="${action}">${label}</button>`
const html = homeHtml(units, button)

test('the contents link every unit, its lesson and each of its practice tabs', () => {
  for (const unit of units) {
    assert.ok(html.includes(`${unit.title} ${unit.emphasis}`))
    for (const stage of ['lesson', 'staff', 'sing', 'keyboard', 'dictate', 'rhythm', 'reference']) {
      assert.ok(html.includes(`data-action="practice-${unit.id}-${stage}"`), `${unit.id} ${stage}`)
    }
  }
  assert.ok(html.includes('data-action="progress"'))
})

test('planned units are the rest of Level 1 in the curriculum, under their titles there', () => {
  const curriculum = readFileSync(new URL('../CURRICULUM.md', import.meta.url), 'utf8')
  const built = units.map(unit => unit.id)
  for (const [id, title] of planned) {
    assert.ok(!built.includes(id), `${id} is built`)
    assert.ok(curriculum.includes(`### ${id} ${title}`), `${id} ${title}`)
  }
  const level = [...curriculum.matchAll(/^### (1\.\d+) /gm)].map(match => match[1])
  assert.deepEqual([...built, ...planned.map(([id]) => id)], level)
})
