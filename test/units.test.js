import test from 'node:test'
import assert from 'node:assert/strict'
import { answerPlayback, barRhythms, beatCount, entrySpace, generateRhythm, generateStepwisePhrase, grade, isRest, measureFeedback, measureMatches, measures, midiOf, pitchName, rhythmFollowup } from '../public/music.js'
import { describeStaff, draggedPitch } from '../public/staff.js'
import { newStaffRound, positionLabel, staffRecord } from '../public/staff-reading.js'
import { describeAttempt, firstResult } from '../public/progress.js'
import { allSkills, isNotation, isRhythmSkill, isPerformed } from '../public/skills.js'
import { units } from '../public/units.js'

const [first, second] = units

// Generated phrases carry one or two quarter or half rests, never on the opening
// note, in the closing measure, or filling a whole measure.
function assertRests(target, spec) {
  const rests = target.filter(isRest)
  assert.ok(rests.length >= 1 && rests.length <= 2)
  assert.ok(rests.every(rest => rest.beats === 1 || (rest.beats === 2 && spec.beats === 4)))
  assert.ok(!isRest(target[0]) && !isRest(target.at(-1)))
  assert.equal(target.at(-1).beats, spec.beats)
}

test('pitches name and sound correctly on both sides of middle C', () => {
  assert.deepEqual([-11, -7, -1, 0, 4, 7].map(pitchName), ['F2', 'C3', 'B3', 'C4', 'G4', 'C5'])
  assert.deepEqual([-11, -7, -1, 0, 4, 7].map(midiOf), [41, 48, 59, 60, 67, 72])
})

test('a measure can be filled in every order of the allowed note values', () => {
  assert.deepEqual(barRhythms(3, [1, 2, 3]).map(bar => bar.join('')).sort(), ['111', '12', '21', '3'])
  assert.equal(barRhythms(4, [1, 2, 3, 4]).length, 8)
  assert.ok(barRhythms(2, [1, 2, 3, 4]).every(bar => beatCount(bar.map(beats => ({ beats }))) === 2))
})

test('Unit 1.1 melodies are two stepwise measures of 3/4 or 4/4 from C4 to G4, ending on C', () => {
  const meters = new Set()
  let previous
  for (let i = 0; i < 300; i++) {
    const exercise = first.newMelody({ previous })
    const { target, spec } = exercise
    meters.add(spec.beats)
    assert.deepEqual([spec.bars, spec.clef, spec.low, spec.high], [2, 'treble', 0, 4])
    assert.deepEqual(measures(target, spec).map(beatCount), [spec.beats, spec.beats])
    assert.ok(target.length >= 4 && !target.some(isRest))
    assert.ok(target.every(note => first.durations.includes(note.beats) && note.pitch >= 0 && note.pitch <= 4))
    assert.ok(target.every((note, n) => !n || Math.abs(note.pitch - target[n - 1].pitch) <= 1))
    assert.ok([0, 2, 4].includes(target[0].pitch))
    assert.equal(target.at(-1).pitch, 0)
    assert.ok(target.at(-1).beats >= 2)
    if (previous) assert.notDeepEqual(target.map(n => n.pitch), previous.target.map(n => n.pitch))
    previous = exercise
  }
  assert.deepEqual([...meters].sort(), [3, 4])
})

test('Unit 1.1 rhythms are two measures on middle C with at least three notes', () => {
  const meters = new Set()
  let previous
  for (let i = 0; i < 200; i++) {
    const exercise = first.newRhythm({ previous })
    const { target, spec } = exercise
    meters.add(spec.beats)
    assert.deepEqual(measures(target, spec).map(beatCount), [spec.beats, spec.beats])
    assert.ok(target.length >= 3 && target.every(note => note.pitch === 0 && first.durations.includes(note.beats)))
    assert.ok(target.at(-1).beats >= 2)
    if (previous) assert.notDeepEqual(target, previous.target)
    previous = exercise
  }
  assert.deepEqual([...meters].sort(), [3, 4])
})

test('a new phrase never repeats the one on show in another tab', () => {
  for (const unit of units) {
    const reserved = unit.newMelody({})
    const line = exercise => exercise.target.filter(note => !isRest(note)).map(note => note.pitch).join()
    for (let i = 0; i < 300; i++) assert.notEqual(line(unit.newMelody({ reserved })), line(reserved))
  }
})

test('focused practice in Unit 1.1 keeps the meter and the missed measure', () => {
  for (let i = 0; i < 100; i++) {
    const source = first.newMelody({})
    const next = first.newMelody({ previous: source, missedBars: [0] })
    const lengths = exercise => measures(exercise.target, exercise.spec)[0].map(note => note.beats)
    assert.equal(next.spec.beats, source.spec.beats)
    assert.deepEqual(lengths(next), lengths(source))
    assert.equal(next.target.at(-1).pitch, 0)
  }
})

test('Unit 1.2 melodies are stepwise, fill four measures and stay inside their range', () => {
  const meters = new Set()
  let previous
  for (let i = 0; i < 300; i++) {
    const exercise = second.newMelody({ previous })
    const { target, spec } = exercise
    meters.add(spec.beats)
    assert.deepEqual(measures(target, spec).map(beatCount), Array(4).fill(spec.beats))
    const sounding = target.filter(note => !isRest(note))
    assert.ok(target.every(note => second.durations.includes(note.beats)))
    assert.ok(sounding.every(note => note.pitch >= 0 && note.pitch <= 7))
    assert.ok(sounding.every((note, n) => !n || Math.abs(note.pitch - sounding[n - 1].pitch) <= 1))
    assertRests(target, spec)
    assert.ok([0, 2, 4, 7].includes(target[0].pitch))
    assert.ok([0, 7].includes(target.at(-1).pitch))
    assert.equal(target.at(-1).beats, spec.beats)
    if (previous) assert.notDeepEqual(sounding.map(n => n.pitch), previous.target.filter(n => !isRest(n)).map(n => n.pitch))
    assert.ok(grade(target, target, { spec }).every(bar => bar.pitch && bar.rhythm))
    previous = exercise
  }
  assert.deepEqual([...meters].sort(), [2, 3, 4])
})

test('the left-hand keyboard phrase reads bass clef from C3 to G3 and ends on C3', () => {
  for (let i = 0; i < 100; i++) {
    const { target, spec } = second.newKeyboardPhrase({})
    assert.equal(spec.clef, 'bass')
    assert.ok(target.every(note => isRest(note) || (note.pitch >= -7 && note.pitch <= -3)))
    assertRests(target, spec)
    assert.equal(target.at(-1).pitch, -7)
    assert.match(describeStaff(target, spec), /^Bass clef, (two|three|four)-four time\. Measure 1: [C-G]3 for .*(rest for [12] beat)/)
  }
})

test('Unit 1.2 rhythms sit on middle C and never repeat the previous pattern', () => {
  let previous
  for (let i = 0; i < 200; i++) {
    const exercise = second.newRhythm({ previous })
    const { target, spec } = exercise
    assert.deepEqual(measures(target, spec).map(beatCount), Array(4).fill(spec.beats))
    assert.ok(target.every(note => isRest(note) || note.pitch === 0))
    assertRests(target, spec)
    if (previous) assert.notDeepEqual(target, previous.target)
    previous = exercise
  }
  const spec = { beats: 2, bars: 4 }
  const only = generateRhythm(spec, [2])
  assert.deepEqual(only.map(note => note.beats), [2, 2, 2, 2])
})

test('focused practice keeps the meter and the rhythm of each missed measure', () => {
  for (let i = 0; i < 100; i++) {
    const source = second.newMelody({})
    const shape = exercise => measures(exercise.target, exercise.spec).map(bar => bar.map(note => note.beats + (isRest(note) ? 'r' : '')))
    const bars = shape(source)
    const next = second.newMelody({ previous: source, missedBars: [1, 2] })
    const nextBars = shape(next)
    assert.equal(next.spec.beats, source.spec.beats)
    assert.deepEqual([nextBars[1], nextBars[2]], [bars[1], bars[2]])
  }
})

test('entry, grading and playback follow a four-measure 4/4 spec', () => {
  const spec = { beats: 4, bars: 4, clef: 'treble', low: 0, high: 7 }
  const target = generateStepwisePhrase(spec, [1, 2, 3, 4], {}, () => 0)
  const answer = [{ pitch: 0, beats: 3, measure: 0 }, { pitch: 1, beats: 4, measure: 2 }]
  assert.deepEqual(entrySpace(answer, null, null, spec), { measure: 0, room: 1 })
  assert.deepEqual(entrySpace(answer, answer[1], null, spec), { measure: 2, room: 4 })
  assert.deepEqual(answerPlayback(answer, spec),
    [answer[0], { pitch: null, beats: 1 }, { pitch: null, beats: 4 }, answer[1]])
  assert.equal(grade(target, answer, { spec }).length, 4)
  const record = firstResult('learner', target, grade(target, target, { spec }), second.skills.melody)
  assert.deepEqual([record.pitch, record.rhythm, record.bars, record.finished], [4, 4, 4, true])
})

test('drags stop at the limits of the exercise, including below middle C', () => {
  assert.equal(draggedPitch(-5, 200, 5, -7, -3), -3)
  assert.equal(draggedPitch(-5, -200, 5, -7, -3), -7)
  assert.equal(draggedPitch(3, 20, 5, 0, 7), 7)
})

test('staff positions are named from the bottom line of each clef', () => {
  assert.equal(positionLabel(0, 'treble'), 'First ledger line below the staff')
  assert.equal(positionLabel(2, 'treble'), 'Bottom line')
  assert.equal(positionLabel(7, 'treble'), 'Third space from the bottom')
  assert.equal(positionLabel(-11, 'bass'), 'Space just below the staff')
  assert.equal(positionLabel(-6, 'bass'), 'Middle line')
  assert.equal(positionLabel(-2, 'bass'), 'Top line')
  assert.equal(positionLabel(0, 'bass'), 'First ledger line above the staff')
})

test('grand-staff rounds stay on one staff and score a letter name in any octave', () => {
  const options = { staves: second.staves, letterNames: true, skill: second.skills.staff.id }
  const clefs = new Set()
  let previous
  for (let i = 0; i < 200; i++) {
    const round = newStaffRound(previous, options)
    clefs.add(round.staff.clef)
    for (const pitch of [round.identify, round.place]) assert.ok(pitch >= round.staff.low && pitch <= round.staff.high)
    assert.notEqual(round.place, round.identify)
    if (previous?.staff === round.staff) assert.notEqual(round.identify, previous.identify)
    previous = round
  }
  assert.deepEqual([...clefs].sort(), ['bass', 'treble'])
  const round = { ...newStaffRound(undefined, options), identify: 7, place: 0, checkedAt: 'now' }
  round.named = 'C'
  const record = staffRecord(round, 'learner')
  assert.deepEqual([record.skill, record.phrase, record.identified, record.placed], ['notation.grand-staff.v1', 'C5 C4', true, null])
  round.named = 'B'
  assert.equal(staffRecord(round, 'learner').identified, false)
  assert.equal('skill' in staffRecord(newStaffRound(), 'learner'), false)
})

test('every skill belongs to one evidence family and has a unique ID', () => {
  assert.equal(new Set(allSkills.map(skill => skill.id)).size, allSkills.length)
  for (const unit of units) {
    const { staff, rhythm, singing, melody, keyboard } = unit.skills
    assert.ok(isNotation(staff.id))
    assert.ok(isRhythmSkill(rhythm.id) && rhythm.id.startsWith('dictation.'))
    assert.ok(melody.id.startsWith('dictation.') && !isRhythmSkill(melody.id))
    assert.ok(isPerformed(singing.id) && isPerformed(keyboard.id))
  }
  const row = { skill_id: second.skills.rhythm.id, first_pitch: null, first_rhythm: 4, measure_count: 4, completed: true }
  assert.equal(describeAttempt(row), 'Rhythmic dictation · Correct on first check · First check: rhythm 4/4 measures.')
  assert.match(describeAttempt({ skill_id: second.skills.keyboard.id, self_assessment: 'close' }), /Functional keyboard · Self-assessed/)
})

test('a rest in place of a note is a rhythm error, named in the feedback', () => {
  const spec = { beats: 4, bars: 1 }
  const target = [{ pitch: 0, beats: 1 }, { pitch: null, beats: 1 }, { pitch: 1, beats: 2 }]
  const swapped = [{ pitch: null, beats: 1 }, { pitch: 0, beats: 1 }, { pitch: 1, beats: 2 }]
  for (const assessPitch of [true, false]) {
    const [result] = grade(target, swapped, { assessPitch, spec })
    assert.equal(result.rhythm, false)
    assert.deepEqual(result.noteIssues, ['a rest but should be a note', 'a note but should be a rest', ''])
    assert.match(measureFeedback(target, swapped, result), /Note 1 is a rest but should be a note\. Note 2 is a note but should be a rest\./)
    assert.ok(grade(target, target, { assessPitch, spec }).every(measureMatches))
    const short = [{ pitch: null, beats: 1 }, { pitch: null, beats: 1 }, { pitch: 1, beats: 2 }]
    assert.equal(grade(target, [{ pitch: null, beats: 2 }, { pitch: 1, beats: 2 }], { assessPitch, spec })[0].noteIssues[0],
      'a rest but should be a note, and too long')
    assert.equal(grade(target, short, { assessPitch, spec })[0].noteIssues[0], 'a rest but should be a note')
  }
  // Rhythm-only grading ignores which pitch a sounding note has, but not a silence.
  const repitched = target.map(note => ({ ...note, pitch: isRest(note) ? null : 4 }))
  assert.ok(grade(target, repitched, { assessPitch: false, spec }).every(measureMatches))
})

test('rests survive focused rhythm practice, playback and the saved phrase', () => {
  const spec = { beats: 3, bars: 2 }
  const target = [{ pitch: 2, beats: 1 }, { pitch: null, beats: 1 }, { pitch: 3, beats: 1 }, { pitch: 4, beats: 3 }]
  const wrong = [{ pitch: 2, beats: 2 }, { pitch: 3, beats: 1 }, { pitch: 4, beats: 3 }]
  const practice = rhythmFollowup(target, grade(target, wrong, { spec }))
  assert.deepEqual(practice.missedBars, [0])
  assert.deepEqual(practice.target.map(note => note.pitch), [0, null, 0, 0])
  assert.deepEqual(answerPlayback(target.map(note => ({ ...note })), spec).map(note => note.pitch), [2, null, 3, 4])
  assert.equal(firstResult('learner', target, grade(target, target, { spec }), second.skills.melody).phrase, '2/1 r/1 3/1 4/3')
  assert.match(describeStaff(target, spec), /Measure 1: E4 for 1 beat, rest for 1 beat, F4 for 1 beat/)
})
