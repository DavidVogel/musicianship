import test from 'node:test'
import assert from 'node:assert/strict'
import { gradeTake, takeFeedback } from '../public/performance.js'
import { detectPitch, segmentNotes } from '../public/listen.js'
import { midiOf } from '../public/music.js'

const spec = { beats: 4, bars: 2, clef: 'treble', low: 0, high: 7 }
// C D E rest | F E D(2)
const target = [{ pitch: 0, beats: 1 }, { pitch: 1, beats: 1 }, { pitch: 2, beats: 1 }, { pitch: null, beats: 1 },
  { pitch: 3, beats: 1 }, { pitch: 2, beats: 1 }, { pitch: 1, beats: 2 }]
// A faithful performance at any tempo and octave. `change` edits one note by index.
function perform({ tempo = 84, octave = 0, change = {} } = {}) {
  const beat = 60 / tempo
  let at = 1.3
  return target.flatMap((note, index) => {
    const start = at
    at += note.beats * beat
    if (note.pitch === null) return []
    return [{ midi: midiOf(note.pitch) + 12 * octave, start, end: at - 0.05, ...change[index]?.(start, at, beat) }]
  })
}
const grade = (take, options) => gradeTake(target, take, { spec, tempo: 84, ...options })
const marks = graded => graded.result.map(bar => [bar.pitch, bar.rhythm])

test('a faithful take passes, at a steady tempo of the student’s own', () => {
  assert.deepEqual(marks(grade(perform())), [[true, true], [true, true]])
  const slower = grade(perform({ tempo: 70 }))
  assert.deepEqual(marks(slower), [[true, true], [true, true]])
  assert.equal(slower.tempo, 70)
  assert.equal(takeFeedback(slower.result[0]), 'Correct.')
})

test('a singer may take the whole phrase in another octave, a keyboard player may not', () => {
  const low = perform({ octave: -1 })
  assert.deepEqual(marks(grade(low, { anyOctave: true })), [[true, true], [true, true]])
  assert.equal(grade(low, { anyOctave: true }).shift, -12)
  assert.deepEqual(marks(grade(low)).map(([pitch]) => pitch), [false, false])
  // One note displaced by an octave is still a wrong note.
  const leap = perform({ change: { 4: () => ({ midi: midiOf(3) + 12 }) } })
  assert.deepEqual(marks(grade(leap, { anyOctave: true })), [[true, true], [false, true]])
})

test('a wrong pitch is named in its measure and leaves the rhythm correct', () => {
  const graded = grade(perform({ change: { 1: () => ({ midi: 64 }) } }))
  assert.deepEqual(marks(graded), [[false, true], [true, true]])
  assert.equal(takeFeedback(graded.result[0]), 'E4 was heard where D4 is written.')
})

test('missing and extra notes fail both pitch and rhythm in their measure', () => {
  const missing = grade(perform().filter((_, index) => index !== 4))
  assert.deepEqual(marks(missing), [[true, true], [false, false]])
  assert.match(takeFeedback(missing.result[1]), /^E4 was not heard/)
  const take = perform()
  take.splice(1, 0, { midi: 61, start: take[0].start + 0.3, end: take[0].start + 0.5 })
  const extra = grade(take)
  assert.deepEqual(marks(extra), [[false, false], [true, true]])
  assert.match(takeFeedback(extra.result[0]), /an extra C♯4 was heard/i)
  assert.deepEqual(marks(grade([])), [[false, false], [false, false]])
})

test('a late entry is located at the note before it', () => {
  // Hold the E through the rest and one more beat, pushing measure 2 back.
  const take = perform()
  for (const note of take.slice(3)) {
    note.start += 60 / 84
    note.end += 60 / 84
  }
  const graded = grade(take, { checkReleases: false })
  assert.deepEqual(marks(graded), [[true, false], [true, true]])
  assert.equal(takeFeedback(graded.result[0]), 'The note after E4 came about a beat late.')
})

test('holding through a rest is caught only when note endings are reliable', () => {
  const held = perform({ change: { 2: (start, end, beat) => ({ end: start + 1.9 * beat }) } })
  assert.deepEqual(marks(grade(held)), [[true, false], [true, true]])
  assert.match(takeFeedback(grade(held).result[0]), /E4 was held through the rest/)
  assert.deepEqual(marks(grade(held, { checkReleases: false })), [[true, true], [true, true]])
})

// A voice-like tone: a fundamental with weaker harmonics.
function tone(midi, seconds, sampleRate = 48000, level = 0.3) {
  const hz = 440 * 2 ** ((midi - 69) / 12)
  return Float32Array.from({ length: Math.round(seconds * sampleRate) }, (_, i) => {
    const phase = 2 * Math.PI * hz * i / sampleRate
    return level * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.3 * Math.sin(3 * phase)) / 1.8
  })
}

test('pitch detection finds the fundamental across the singing and keyboard ranges', () => {
  for (const midi of [36, 48, 55, 60, 67, 72, 84]) {
    for (const sampleRate of [44100, 48000]) {
      const found = detectPitch(tone(midi, 2048 / sampleRate, sampleRate), sampleRate)
      assert.ok(Math.abs(found.midi - midi) < 0.1, `${midi} at ${sampleRate}: ${found.midi}`)
    }
  }
  assert.equal(detectPitch(new Float32Array(2048), 48000).midi, null)
  let seed = 7
  const noise = Float32Array.from({ length: 2048 }, () => ((seed = seed * 1103515245 + 12345 & 0x7fffffff) / 0x40000000 - 1) * 0.3)
  assert.equal(detectPitch(noise, 48000).midi, null)
})

test('pitch estimates become notes, with glides dropped and repeated notes separated', () => {
  const frames = []
  let time = 0
  const add = (seconds, midi, level = 0.2) => {
    for (const end = time + seconds; time < end - 1e-9; time += 0.015) frames.push({ time, midi, level })
  }
  add(0.3, null, 0.001)
  add(0.6, 59.7)   // a C4 sung thirty cents flat, like the rest of the take
  add(0.045, 60.6) // a glide
  add(0.6, 61.7)
  add(0.03, null, 0.18) // the tracker loses the pitch briefly while the sound continues
  add(0.3, 61.7)
  add(0.2, null, 0.001)
  add(0.4, 63.7)
  add(0.06, 63.7, 0.05) // a new attack on the same pitch
  add(0.4, 63.7)
  const notes = segmentNotes(frames)
  assert.deepEqual(notes.map(note => note.midi), [60, 62, 64, 64])
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.05, `${actual} is not near ${expected}`)
  near(notes[0].start, 0.3)
  near(notes[1].end - notes[1].start, 0.93)
  near(notes[3].start - notes[2].start, 0.43)
  assert.deepEqual(segmentNotes([]), [])
})
