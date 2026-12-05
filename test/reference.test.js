import test from 'node:test'
import assert from 'node:assert/strict'
import { glossary, references } from '../public/reference.js'
import { lessons } from '../public/lessons.js'
import { lessonClip } from '../public/lesson.js'
import { units } from '../public/units.js'

const termsOf = unit => references[unit.id].sections.flatMap(section => section.blocks).find(block => block.terms).terms

test('every unit has a reference page with key ideas, charts and a glossary', () => {
  for (const unit of units) {
    const page = references[unit.id]
    assert.ok(page.title && page.intro)
    assert.equal(page.sections[0].title, 'Key ideas')
    assert.equal(page.sections.at(-1).title, 'Glossary')
    const blocks = page.sections.flatMap(section => section.blocks)
    for (const kind of ['values', 'table', 'staves', 'keyboard', 'terms']) assert.ok(blocks.some(block => block[kind]), kind)
    for (const block of blocks) if (block.table) assert.ok(block.table.rows.every(row => row.length === block.table.head.length))
  }
})

test('a glossary lists every term taught so far, once, in alphabetical order', () => {
  const sofar = []
  for (const unit of units) {
    sofar.push(...glossary[unit.id].map(([term]) => term))
    const terms = termsOf(unit).map(([term]) => term)
    assert.deepEqual(terms, [...sofar].sort((a, b) => a.localeCompare(b)))
    assert.equal(new Set(terms).size, terms.length)
    assert.ok(termsOf(unit).every(([, meaning]) => meaning.endsWith('.')))
  }
})

test('every term a lesson sets in bold is in that unit’s glossary', () => {
  for (const unit of units) {
    const known = termsOf(unit).map(([term]) => term.toLowerCase())
    const text = lessons[unit.id].sections.flatMap(section => section.blocks).filter(block => typeof block === 'string').join(' ')
    // Bold is also used for emphasis: counted beats, whole sentences and "C is the white key…".
    const bold = [...text.matchAll(/<b>([^<]+)<\/b>/g)].map(match => match[1].toLowerCase()).filter(term => !/[.]|^one$/.test(term))
    for (const term of bold) assert.ok(known.some(entry => entry === term || entry === term + 's' || entry + 's' === term), `${unit.id}: ${term}`)
  }
})

test('reference examples stay within the unit and can be played', () => {
  for (const unit of units) {
    const [low, high] = [Math.min(...unit.staves.map(staff => staff.low)), Math.max(...unit.staves.map(staff => staff.high))]
    references[unit.id].sections.forEach((section, s) => section.blocks.forEach((block, b) => {
      if (block.values) assert.ok(block.values.every(beats => unit.durations.includes(beats)))
      if (!block.staves) return
      assert.ok(block.staves.every(staff => staff.pitches.length === block.labels.length && staff.pitches.every(pitch => pitch >= low && pitch <= high)))
      assert.equal(lessonClip(unit, `reference-${s}-${b}`).notes.length, block.labels.length)
    }))
  }
})
