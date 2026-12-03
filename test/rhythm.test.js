import test from 'node:test'
import assert from 'node:assert/strict'
import { grade, measureFeedback, measureMatches, measures, rhythmFollowup } from '../public/music.js'
import { describeAttempt, firstResult } from '../public/progress.js'
import { unitOne } from '../public/skills.js'

// A two-measure phrase in 3/4 with a skip, as an earlier version of Unit 1.1 used.
const sample = [[0, 1], [1, 1], [2, 1], [4, 2], [3, 1]].map(([pitch, beats]) => ({ pitch, beats }))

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
  const target = sample
  const answer = target.map(note => ({ ...note, pitch: 0 }))
  assert.equal(rhythmFollowup(target, grade(target, answer)), null)
  const bars = measures(answer)
  const missed = [bars[0], [{ pitch: 0, beats: 3 }]].flat()
  const practice = rhythmFollowup(target, grade(target, missed))
  assert.deepEqual(practice.missedBars, [1])
  assert.deepEqual(practice.target, answer)
  assert.notDeepEqual(target, answer)
})
