import test from 'node:test'
import assert from 'node:assert/strict'
import { buildIndex, search } from '../public/search.js'
import { units } from '../public/units.js'
import { lessons } from '../public/lessons.js'
import { glossary } from '../public/reference.js'

const index = buildIndex(units)
const find = query => search(index, query)

test('every unit, lesson section and practice tab can be found', () => {
  for (const unit of units) {
    const sections = lessons[unit.id].sections.length
    assert.equal(index.filter(entry => entry.action.startsWith(`find-${unit.id}-lesson-`)).length, sections)
    for (const [term] of glossary[unit.id]) assert.ok(index.some(entry => entry.title === term && entry.action.startsWith(`find-${unit.id}-reference-`)), term)
    for (const stage of ['lesson', 'staff', 'sing', 'keyboard', 'dictate', 'rhythm']) {
      assert.ok(index.some(entry => entry.action === `practice-${unit.id}-${stage}`))
    }
  }
  assert.ok(index.every(entry => entry.title && entry.text && !/[<>]/.test(entry.title + entry.text)))
})

test('a search finds the lesson section that teaches a term', () => {
  assert.match(find('bass clef')[0].action, /^find-1\.2-(lesson|reference)-\d+$/)
  // A term's own glossary entry comes first.
  assert.deepEqual([find('tonic')[0].where, find('tonic')[0].action.slice(0, 19)], ['Unit 1.1 / Glossary', 'find-1.1-reference-'])
  assert.ok(find('dotted half').some(hit => hit.action.startsWith('find-1.1-')))
  assert.equal(find('sight singing')[0].action, 'practice-1.1-sing')
  assert.equal(find('progress')[0].action, 'progress')
  assert.ok(find('3/4').length)
})

test('every word must match, at the start of a word, in any letter case', () => {
  assert.deepEqual(find('bass xylophone'), [])
  assert.deepEqual(find('zzz'), [])
  assert.deepEqual(find('a'), [])
  assert.deepEqual(find('  '), [])
  // "rest" finds "rests" but "est" does not find "rest".
  assert.ok(find('REST').length)
  assert.ok(find('rest').every(hit => !/<mark>est/i.test(hit.snippet)))
  assert.deepEqual(find('ests'), [])
})

test('matches are marked in an excerpt that is safe to insert as HTML', () => {
  const [hit] = find('bass clef')
  assert.match(hit.title + hit.snippet, /<mark>bass<\/mark>/i)
  assert.ok(hit.snippet.replace(/<\/?mark>/g, '').length < 170)
  assert.ok(!/<(?!\/?mark>)/.test(hit.title + hit.snippet))
  assert.deepEqual(find('.*'), [])
  assert.deepEqual(find('<i>(('), [])
  // A note name is a whole word: "c" finds the note C, not "clef".
  assert.ok(find('middle c').every(hit => !/<mark>c<\/mark>[a-z]/i.test(hit.title + ' ' + hit.snippet)))
  assert.match(find('middle c')[0].title, /<mark>Middle<\/mark> <mark>C<\/mark>/)
})
