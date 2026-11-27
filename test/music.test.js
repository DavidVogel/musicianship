import test from 'node:test'
import assert from 'node:assert/strict'
import { answerPlayback, beatCount, entrySpace, drawPhrase, grade, measureFeedback, measures, mergeAdjacentNotes, phrases, splitHeldNote } from '../public/music.js'
import { describeStaff, draggedPitch } from '../public/staff.js'

test('each phrase fills two bars in 3/4 and includes a tonic-triad skip', () => {
  for (const phrase of phrases) {
    assert.deepEqual(measures(phrase).map(beatCount), [3, 3])
    assert.ok(phrase.every(n => [1, 2, 3].includes(n.beats) && n.pitch >= 0 && n.pitch <= 4))
    assert.ok(phrase.some((n, i) => i && n.pitch % 2 === 0 && Math.abs(phrase[i-1].pitch - n.pitch) === 2))
    assert.ok(grade(phrase, phrase).every(r => r.pitch && r.rhythm))
  }
})
test('grades pitch and rhythm independently by measure, including different note counts', () => {
  const phrase = phrases[0]
  const modified = phrase.map(n => ({ ...n }))
  modified[0].pitch += 1
  ;[modified[3].beats, modified[4].beats] = [modified[4].beats, modified[3].beats]
  assert.deepEqual(grade(phrase, modified), [
    { pitch: false, rhythm: true, count: true, noteIssues: ['too high', '', ''] },
    { pitch: true, rhythm: false, count: true, noteIssues: ['too short', 'too long'] }
  ])
  assert.equal(grade(phrase, [{ pitch: 0, beats: 3 }, ...phrase.slice(3)])[0].count, false)
})
test('new dictations differ in contour even across pool resets', () => {
  const used = new Set()
  let previous = phrases[0]
  for (let i = 0; i < 100; i++) {
    const next = drawPhrase(used, previous)
    assert.notDeepEqual(next.map(n => n.pitch), previous.map(n => n.pitch))
    previous = next
  }
})
test('staff exposes readable measures and never describes a hidden answer', () => {
  assert.match(describeStaff([]), /Measure 1: empty. Measure 2: empty/)
  assert.match(describeStaff(phrases[0]), /C4 for 1 beat/)
})

test('revising an earlier measure preserves later notes and exposes only the available beats', () => {
  const target = phrases[0]
  const answer = measures(target).flatMap((bar, measure) => bar.map(note => ({ ...note, measure })))
  const second = measures(answer)[1]
  assert.deepEqual(entrySpace(answer, answer[0]), { measure: 0, room: 1 })
  answer.splice(1, 1)
  assert.deepEqual(entrySpace(answer, answer[0]), { measure: 0, room: 2 })
  assert.deepEqual(entrySpace(answer, null), { measure: 0, room: 1 })
  assert.deepEqual(answerPlayback(answer), [answer[0], answer[1], { pitch: null, beats: 1 }, ...second])
  answer.push({ ...target[2], measure: 0 })
  assert.deepEqual(entrySpace(answer, null), { measure: -1, room: 0 })
  assert.deepEqual(measures(answer)[1], second)
  assert.deepEqual(grade(target, answer)[1], { pitch: true, rhythm: true, count: true, noteIssues: ['', ''] })
  assert.deepEqual(answerPlayback(answer), measures(answer).flat())
})

test('vertical drags snap by staff spacing and stop at the lesson pitch limits', () => {
  assert.equal(draggedPitch(2, 2, 5), 2)
  assert.equal(draggedPitch(2, 4, 5), 3)
  assert.equal(draggedPitch(2, -8, 5), 0)
  assert.equal(draggedPitch(2, -200, 5), 0)
  assert.equal(draggedPitch(2, 200, 5), 4)
})

test('feedback explains a missing attack or identifies individual pitch and duration errors', () => {
  const target = phrases[0]
  const expected = measures(target)[1]
  const describe = bar => {
    const answer = [...measures(target)[0], ...bar]
    return measureFeedback(expected, bar, grade(target, answer)[1])
  }
  assert.equal(describe([{ pitch: 3, beats: 3 }]), 'You entered 1 note. The melody has 2 notes. Note 1 is too low and too long.')
  assert.equal(describe([{ pitch: 2, beats: 1 }, { pitch: 4, beats: 2 }]),
    'Note 1 is too low and too short. Note 2 is too high and too long.')
  assert.equal(describe(expected), 'Pitch and rhythm match.')
})

test('missing and extra attacks mark the notes to edit and preserve a matching final beat', () => {
  const quarters = [0, 1, 2].map(pitch => ({ pitch, beats: 1 }))
  const held = [{ pitch: 0, beats: 2 }, quarters[2]]
  assert.deepEqual(grade(quarters, held)[0].noteIssues, ['too long', ''])
  assert.deepEqual(grade(held, quarters)[0].noteIssues, ['too short', 'an extra note on beat 2', ''])
  assert.deepEqual(grade(quarters, quarters)[0].noteIssues, ['', '', ''])
})

test('insertion uses the anchor measure even when an earlier measure also has a free beat', () => {
  const notes = [0, 1].flatMap(measure => [0, 2].map(pitch => ({ pitch, beats: 1, measure })))
  const anchor = notes.at(-1)
  assert.deepEqual(entrySpace(notes, null, anchor), { measure: 1, room: 1 })
  notes.splice(notes.indexOf(anchor), 0, { measure: 1, pitch: 1, beats: 1 })
  assert.deepEqual(entrySpace(notes, null, anchor), { measure: 1, room: 0 })
  assert.deepEqual(entrySpace(notes, null), { measure: 0, room: 1 })
  assert.deepEqual(measures(notes)[1].map(n => n.pitch), [0, 1, 2])
})

test('splitting a held note preserves the measure and the timing of later notes', () => {
  for (const [beats, firstBeats] of [[2, 1], [3, 1], [3, 2]]) {
    const source = { pitch: 2, beats, measure: 0 }
    const bar = beats === 2 ? [{ pitch: 0, beats: 1, measure: 0 }, source] : [source]
    const next = { pitch: 4, beats: 3, measure: 1 }
    const answer = [...bar, next]
    const tail = splitHeldNote(answer, source, firstBeats)
    assert.deepEqual(tail, { pitch: 2, beats: beats - firstBeats, measure: 0 })
    assert.equal(source.beats, firstBeats)
    assert.equal(answer.at(-2), tail)
    assert.equal(answer.at(-1), next)
    assert.deepEqual(measures(answer).map(beatCount), [3, 3])
    tail.pitch = 3
    assert.equal(source.pitch, 2)
  }
})

test('invalid split points leave the note intact', () => {
  const note = { pitch: 1, beats: 2, measure: 1 }
  const answer = [note]
  for (const n of [-1, 0, 0.5, 2, 3]) assert.equal(splitHeldNote(answer, note, n), null)
  assert.equal(splitHeldNote(answer, { ...note }, 1), null)
  assert.deepEqual(answer, [{ pitch: 1, beats: 2, measure: 1 }])
})

test('merging in either direction preserves the earlier pitch, timing, and original objects for undo', () => {
  for (const reverse of [false, true]) {
    const first = { pitch: 1, beats: 1, measure: 0 }
    const second = { pitch: 3, beats: 2, measure: 0 }
    const other = { pitch: 4, beats: 3, measure: 1 }
    const answer = [first, other, second]
    const entry = reverse ? mergeAdjacentNotes(answer, second, first) : mergeAdjacentNotes(answer, first, second)
    assert.deepEqual(answer, [{ pitch: 1, beats: 3, measure: 0 }, other])
    assert.deepEqual(entry.mergedFrom, [first, second])
    assert.equal(entry.mergedFrom[0].beats, 1)
    assert.deepEqual(answerPlayback(answer), [entry.note, other])
  }
})

test('a merge requires two adjacent notes from the same measure', () => {
  const answer = [0, 1, 2, 3].map((pitch, i) => ({ pitch, beats: 1, measure: i === 3 ? 1 : 0 }))
  for (const pair of [[0, 2], [2, 3], [0, 0]]) assert.equal(mergeAdjacentNotes(answer, answer[pair[0]], answer[pair[1]]), null)
  assert.equal(answer.length, 4)
})
