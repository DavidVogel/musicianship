import test from 'node:test'
import assert from 'node:assert/strict'
import { drawPhrase, phrases, measures, pitches, skipHint } from '../public/music.js'
import { firstResult, describeAttempt } from '../public/progress.js'
import { selfAssessments, unitOne } from '../public/skills.js'

test('every singing hint locates and names a real skip, including across bar lines', () => {
  for (const phrase of phrases) {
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
    assert.equal(pitches[prior.pitch], from)
    assert.equal(pitches[landing.pitch], to)
    assert.equal(landing.pitch - prior.pitch, direction === 'up' ? 2 : -2)
  }
})

test('a fresh phrase changes contour and keeps the active dictation hidden across pool resets', () => {
  const reserved = phrases[0]
  const used = new Set(phrases)
  let previous = phrases[1]
  for (let round = 0; round < phrases.length * 2; round++) {
    const next = drawPhrase(used, previous, [], reserved)
    assert.notEqual(next, reserved)
    assert.notDeepEqual(next.map(n => n.pitch), previous.map(n => n.pitch))
    previous = next
  }
})

test('a recorded take is stored like a dictation, and earlier self-ratings still read correctly', () => {
  const graded = [{ pitch: true, rhythm: true }, { pitch: false, rhythm: true }]
  const singing = firstResult('student', phrases[0], graded, unitOne.singing)
  const playing = firstResult('student', phrases[0], graded, unitOne.keyboard)
  assert.deepEqual([singing.skill, singing.pitch, singing.rhythm, singing.bars, singing.finished], [unitOne.singing.id, 1, 2, 2, false])
  assert.equal(playing.skill, unitOne.keyboard.id)
  assert.notEqual(playing.attempt, singing.attempt)
  assert.equal(playing.phrase, phrases[0].map(n => n.pitch + '/' + n.beats).join(' '))
  assert.equal(describeAttempt({ skill_id: singing.skill, first_pitch: 1, first_rhythm: 2, measure_count: 2, completed: true }),
    'Sight singing · Corrected on a later take · First take: pitch 1/2 measures, rhythm 2/2 measures.')
  for (const [assessment, label] of Object.entries(selfAssessments)) {
    assert.equal(describeAttempt({ skill_id: unitOne.keyboard.id, self_assessment: assessment }), 'Functional keyboard · Self-assessed · ' + label)
  }
})
