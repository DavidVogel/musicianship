import test from 'node:test'
import assert from 'node:assert/strict'
import { drawPhrase, phrases, measures, pitches, skipHint } from '../public/music.js'
import { singingResult, describeAttempt } from '../public/progress.js'
import { singingAssessments, unitOne } from '../public/skills.js'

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

test('singing records carry the phrase and student response; history identifies the assessment method', () => {
  const records = Object.entries(singingAssessments).map(([assessment, label]) => {
    const record = singingResult('learner', phrases[0], assessment)
    assert.equal(record.phrase, phrases[0].map(n => n.pitch + '/' + n.beats).join(' '))
    assert.equal(record.assessment, assessment)
    assert.equal(describeAttempt({ skill_id: unitOne.singing.id, self_assessment: assessment }),
      'Sight singing · Self-assessed · ' + label)
    return record
  })
  assert.equal(new Set(records.map(record => record.attempt)).size, records.length)
})
