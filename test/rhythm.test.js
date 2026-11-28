import test from 'node:test'
import assert from 'node:assert/strict'
import { beatCount, drawPhrase, drawRhythm, grade, measureFeedback, measureMatches, measures, phrases, rhythmFollowup } from '../public/music.js'
import { describeAttempt, firstResult } from '../public/progress.js'
import { unitOne } from '../public/skills.js'

test('each cycle offers all 16 two-bar rhythms on middle C without a boundary repeat', () => {
  const used = new Set()
  let previous
  for (let cycle = 0; cycle < 3; cycle++) {
    const seen = new Set()
    for (let i = 0; i < 16; i++) {
      const pattern = drawRhythm(used, previous)
      assert.notDeepEqual(pattern, previous)
      assert.deepEqual(measures(pattern).map(beatCount), [3, 3])
      assert.ok(pattern.every(note => note.pitch === 0 && [1, 2, 3].includes(note.beats)))
      seen.add(pattern.map(note => note.beats).join())
      previous = pattern
    }
    assert.equal(seen.size, 16)
  }
})

test('rhythm feedback and first-check history assess only attacks and durations', () => {
  const notes = beats => beats.map(length => ({ pitch: 0, beats: length }))
  const target = notes([2, 1, 3])
  const answer = notes([1, 1, 1, 3])
  answer.at(-1).pitch = 4
  const result = grade(target, answer, { assessPitch: false })
  assert.deepEqual(result.map(measureMatches), [false, true])
  assert.deepEqual(result[0].noteIssues, ['too short', 'an extra note on beat 2', ''])
  assert.equal(measureFeedback(measures(target)[1], measures(answer)[1], result[1]), 'The rhythm matches.')
  const record = firstResult('learner', target, result, unitOne.rhythm)
  assert.deepEqual([record.skill, record.pitch, record.rhythm, record.finished], [unitOne.rhythm.id, null, 1, false])
  const row = { skill_id: record.skill, first_pitch: null, first_rhythm: 1, measure_count: 2, completed: true }
  assert.match(describeAttempt(row), /Rhythmic dictation · Corrected after feedback · First check: rhythm 1\/2/)
  assert.doesNotMatch(describeAttempt(row), /pitch/)
  assert.match(describeAttempt({ ...row, first_rhythm: 2 }), /Correct on first check/)
  assert.match(describeAttempt({ ...row, skill_id: unitOne.melody.id, first_pitch: 0 }), /pitch 0\/2 measures, rhythm 1\/2/)
})

test('only missed rhythms on the first melodic check generate focused practice', () => {
  const target = phrases[0]
  const answer = target.map(note => ({ ...note, pitch: 0 }))
  assert.equal(rhythmFollowup(target, grade(target, answer)), null)
  const bars = measures(answer)
  const missed = [bars[0], [{ pitch: 0, beats: 3 }]].flat()
  const practice = rhythmFollowup(target, grade(target, missed))
  assert.deepEqual(practice.missedBars, [1])
  assert.deepEqual(practice.target, answer)
  assert.notDeepEqual(target, answer)
})

test('a fresh melody reuses missed rhythms on a different contour when available', () => {
  const contour = phrase => phrase.map(note => note.pitch)
  const lengths = phrase => measures(phrase).map(bar => bar.map(note => note.beats))
  for (const source of phrases) {
    for (const missed of [[0], [1], [0, 1]]) {
      const used = new Set([source])
      const next = drawPhrase(used, source, missed)
      assert.notDeepEqual(contour(next), contour(source))
      for (const bar of missed) assert.deepEqual(lengths(next)[bar], lengths(source)[bar])
      assert.ok(used.has(next))
    }
  }
  // Only one unseen phrase remains, with a different rhythm.
  const source = phrases[0]
  const last = phrases.at(-1)
  const used = new Set(phrases.filter(phrase => phrase !== last))
  assert.equal(drawPhrase(used, source, [0, 1]), last)
})
