import test from 'node:test'
import assert from 'node:assert/strict'
import { progressHtml, skillProgress, unitProgress } from '../public/mastery.js'
import { units } from '../public/units.js'

const now = Date.parse('2026-11-29T12:00:00Z')
const at = daysAgo => new Date(now - daysAgo * 86400000).toISOString()
const repeat = (count, row) => Array.from({ length: count }, () => ({ first_checked_at: at(0), ...row }))
const dictation = (pitch, rhythm, bars = 4) => ({ first_pitch: pitch, first_rhythm: rhythm, measure_count: bars })
const staff = (identified, placed) => ({ first_identification: identified, first_placement: placed })

test('a skill with no attempts is not started', () => {
  assert.equal(skillProgress('dictation.steps-skips.v1', [], now).state, 'new')
  assert.equal(skillProgress('dictation.steps-skips.v1', undefined, now).state, 'new')
})

test('note reading needs 18 of the last 20 first answers', () => {
  const id = 'notation.grand-staff.v1'
  assert.equal(skillProgress(id, repeat(9, staff(true, true)), now).state, 'practicing')
  assert.equal(skillProgress(id, repeat(10, staff(true, true)), now).state, 'mastered')
  const twoMissed = [staff(false, true), staff(true, false), ...repeat(8, staff(true, true))].map(row => ({ first_checked_at: at(0), ...row }))
  assert.deepEqual(skillProgress(id, twoMissed, now), { state: 'mastered', detail: '18 of last 20 correct' })
  const threeMissed = [{ first_checked_at: at(0), ...staff(false, false) }, ...twoMissed]
  assert.equal(skillProgress(id, threeMissed, now).state, 'practicing')
  // An unanswered placement is not counted against the student.
  assert.equal(skillProgress(id, repeat(3, staff(true, null)), now).detail, '3 of last 3 correct')
})

test('dictation needs 80 percent of measures across five dictations, for pitch and rhythm', () => {
  const melody = 'dictation.stepwise-octave.v1'
  assert.equal(skillProgress(melody, repeat(4, dictation(4, 4)), now).state, 'practicing')
  assert.equal(skillProgress(melody, repeat(5, dictation(4, 4)), now).state, 'mastered')
  const weakPitch = [...repeat(3, dictation(2, 4)), ...repeat(2, dictation(4, 4))]
  assert.equal(skillProgress(melody, weakPitch, now).state, 'practicing')
  assert.equal(skillProgress(melody, weakPitch, now).detail, 'pitch 14 of 20, rhythm 20 of 20 measures on first check, last 5 dictations')
  // Only the five most recent count, so early misses age out.
  assert.equal(skillProgress(melody, [...repeat(5, dictation(4, 4)), ...repeat(5, dictation(0, 0))], now).state, 'mastered')
  const rhythm = 'dictation.simple-meter-rhythm.v1'
  assert.equal(skillProgress(rhythm, repeat(5, dictation(null, 4)), now).state, 'mastered')
  assert.equal(skillProgress(rhythm, repeat(5, dictation(null, 3)), now).state, 'practicing')
})

test('performed skills need three recorded takes in a row with no more than one slip', () => {
  const id = 'singing.stepwise-octave.v1'
  const takes = (...rows) => rows.map(([pitch, rhythm]) => ({ first_checked_at: at(0), ...dictation(pitch, rhythm) }))
  assert.equal(skillProgress(id, takes([4, 4], [4, 4]), now).state, 'practicing')
  assert.equal(skillProgress(id, takes([4, 4], [3, 4], [4, 3], [0, 0]), now).state, 'mastered')
  assert.deepEqual(skillProgress(id, takes([3, 3], [4, 4], [4, 4], [4, 4]), now),
    { state: 'practicing', detail: '2 of last 3 recorded takes with no more than one slip' })
  // Ratings from before takes were graded are ignored.
  const rated = repeat(5, { self_assessment: 'close' })
  assert.equal(skillProgress(id, rated, now).state, 'new')
  assert.equal(skillProgress(id, [...takes([4, 4]), ...rated], now).detail, '1 of last 1 recorded take with no more than one slip')
})

test('a mastered skill left for a week is due for review', () => {
  const rows = repeat(5, dictation(4, 4)).map(row => ({ ...row, first_checked_at: at(9) }))
  assert.deepEqual(skillProgress('dictation.steps-skips.v1', rows, now), { state: 'review', detail: 'last practiced 9 days ago' })
  const unfinished = repeat(2, dictation(4, 4)).map(row => ({ ...row, first_checked_at: at(30) }))
  assert.equal(skillProgress('dictation.steps-skips.v1', unfinished, now).state, 'practicing')
})

test('a unit is complete when all five skills are mastered', () => {
  const [first] = units
  const history = new Map([
    [first.skills.staff.id, repeat(10, staff(true, true))],
    [first.skills.melody.id, repeat(5, dictation(2, 2, 2))],
    [first.skills.rhythm.id, repeat(5, dictation(null, 2, 2))],
    [first.skills.singing.id, repeat(3, dictation(2, 2, 2))],
    [first.skills.keyboard.id, repeat(2, dictation(2, 2, 2))]
  ])
  let unit = unitProgress(first, history, now)
  assert.deepEqual([unit.mastered, unit.complete], [4, false])
  history.set(first.skills.keyboard.id, repeat(3, dictation(2, 1, 2)))
  unit = unitProgress(first, history, now)
  assert.deepEqual([unit.mastered, unit.complete], [5, true])
  assert.deepEqual(unit.skills.map(skill => skill.stage), ['staff', 'sing', 'keyboard', 'dictate', 'rhythm'])
})

test('the progress page lists every unit with a way into each skill', () => {
  const guest = progressHtml(units, { status: 'guest' }, now)
  assert.match(guest, /practicing as a guest/)
  assert.equal(guest.match(/Not started/g).length, 10)
  const ready = progressHtml(units, { status: 'ready', history: new Map([[units[1].skills.rhythm.id, repeat(5, dictation(null, 4))]]), recent: [] }, now)
  assert.match(ready, /data-action="practice-1\.2-rhythm"/)
  assert.match(ready, /1 of 5 mastered/)
  assert.doesNotMatch(ready, /guest|Recent practice/)
})
