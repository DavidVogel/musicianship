import test from 'node:test'
import assert from 'node:assert/strict'
import { measures, pitchLetter, skipHint } from '../public/music.js'
import { firstResult, describeAttempt } from '../public/progress.js'
import { selfAssessments, unitOne } from '../public/skills.js'

// Two-measure lines in 3/4, each with one skip of a third.
const line = (pitches, beats) => pitches.map((pitch, index) => ({ pitch, beats: beats[index] }))
const skipping = [
  line([0, 1, 2, 4, 3], [1, 1, 1, 2, 1]), line([4, 2, 3, 2, 1], [1, 2, 1, 1, 1]),
  line([0, 2, 1, 0], [1, 2, 1, 2]), line([2, 1, 0, 2, 3, 4], [1, 1, 1, 1, 1, 1]), line([4, 3, 2, 0], [3, 1, 1, 1])
]
const sample = skipping[0]

test('every singing hint locates and names a real skip, including across bar lines', () => {
  for (const phrase of skipping) {
    const hint = skipHint(phrase)
    const match = /^Sing (up|down) a third from ([C-G])4 to ([C-G])4\. Land on beat ([1-3]) of measure ([12])\.$/.exec(hint)
    assert.ok(match, hint)
    const [, direction, from, to, beat, measure] = match
    const bar = measures(phrase)[Number(measure) - 1]
    let onset = 1
    const landing = bar.find(note => {
      if (onset === Number(beat)) return true
      onset += note.beats
      return false
    })
    const prior = phrase[phrase.indexOf(landing) - 1]
    assert.equal(pitchLetter(prior.pitch), from)
    assert.equal(pitchLetter(landing.pitch), to)
    assert.equal(landing.pitch - prior.pitch, direction === 'up' ? 2 : -2)
  }
})

test('a stepwise phrase gets no skip hint', () => {
  assert.equal(skipHint(line([0, 1, 2, 1, 0], [1, 1, 1, 1, 2])), '')
})

test('a recorded take is stored like a dictation, and earlier self-ratings still read correctly', () => {
  const graded = [{ pitch: true, rhythm: true }, { pitch: false, rhythm: true }]
  const singing = firstResult('student', sample, graded, unitOne.singing)
  const playing = firstResult('student', sample, graded, unitOne.keyboard)
  assert.deepEqual([singing.skill, singing.pitch, singing.rhythm, singing.bars, singing.finished], [unitOne.singing.id, 1, 2, 2, false])
  assert.equal(playing.skill, unitOne.keyboard.id)
  assert.notEqual(playing.attempt, singing.attempt)
  assert.equal(playing.phrase, sample.map(n => n.pitch + '/' + n.beats).join(' '))
  assert.equal(describeAttempt({ skill_id: singing.skill, first_pitch: 1, first_rhythm: 2, measure_count: 2, completed: true }),
    'Sight singing · Corrected on a later take · First take: pitch 1/2 measures, rhythm 2/2 measures.')
  for (const [assessment, label] of Object.entries(selfAssessments)) {
    assert.equal(describeAttempt({ skill_id: unitOne.keyboard.id, self_assessment: assessment }), 'Functional keyboard · Self-assessed · ' + label)
  }
})
