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
  // What was heard is written out as the phrase itself, in the written octave.
  const low = grade(perform({ tempo: 70, octave: -1 }), { anyOctave: true })
  assert.deepEqual(low.heard.map(bar => bar.map(note => [note.midis[0] ?? null, note.beats])),
    [[[60, 1], [62, 1], [64, 1], [null, 1]], [[65, 1], [64, 1], [62, 2]]])
  assert.ok(low.heard.flat().every(note => !note.flagged))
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

test('a take with every note wrong is still written in the octave of the page', () => {
  const flat = octave => perform({ octave }).map(note => ({ ...note, midi: note.midi - 1 }))
  for (const octave of [-2, -1, 0, 1]) {
    const graded = grade(flat(octave), { anyOctave: true })
    assert.equal(graded.shift, 12 * octave)
    assert.deepEqual(graded.heard.flat().filter(note => note.midis.length).map(note => note.midis[0]), [59, 61, 63, 64, 63, 61])
    assert.deepEqual(marks(graded).map(([pitch]) => pitch), [false, false])
  }
})

test('a wrong pitch is named in its measure and leaves the rhythm correct', () => {
  const graded = grade(perform({ change: { 1: () => ({ midi: 64 }) } }))
  assert.deepEqual(marks(graded), [[false, true], [true, true]])
  assert.equal(takeFeedback(graded.result[0]), 'Compare the pitches.')
  assert.deepEqual(graded.heard[0][1], { midis: [64], beats: 1, tied: false, flagged: true, off: [] })
})

test('missing and extra notes fail both pitch and rhythm in their measure', () => {
  const missing = grade(perform().filter((_, index) => index !== 4))
  assert.deepEqual(marks(missing), [[true, true], [false, false]])
  assert.deepEqual(missing.heard[1].map(note => [note.midis[0] ?? null, note.beats]), [[65, 1], [null, 1], [62, 2]])
  const take = perform()
  take.splice(1, 0, { midi: 61, start: take[0].start + 0.3, end: take[0].start + 0.5 })
  const extra = grade(take)
  assert.deepEqual(marks(extra), [[false, false], [true, true]])
  assert.deepEqual(extra.heard[0].map(note => [note.midis[0] ?? null, note.beats, note.flagged]),
    [[60, 0.5, false], [61, 0.5, true], [62, 1, false], [64, 1, false], [null, 1, false]])
  assert.deepEqual(marks(grade([])), [[false, false], [false, false]])
  assert.deepEqual(grade([]).heard, [])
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
  assert.equal(takeFeedback(graded.result[0]), 'Compare the rhythm.')
  // The transcription runs a beat long, so the last note is tied into a third measure.
  assert.deepEqual(graded.heard.map(bar => bar.map(note => [note.midis[0] ?? null, note.beats])),
    [[[60, 1], [62, 1], [64, 1], [null, 1]], [[null, 1], [65, 1], [64, 1], [62, 1]], [[62, 1], [null, 2], [null, 1]]])
  assert.deepEqual(graded.heard.flat().filter(note => note.flagged).map(note => note.midis), [[65]])
  assert.ok(graded.heard[1][3].tied)
})

test('holding through a rest is caught only when note endings are reliable', () => {
  const held = perform({ change: { 2: (start, end, beat) => ({ end: start + 1.9 * beat }) } })
  assert.deepEqual(marks(grade(held)), [[true, false], [true, true]])
  assert.deepEqual(grade(held).heard[0][2], { midis: [64], beats: 2, tied: false, flagged: true, off: [] })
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

test('an untidy but recognisable sung take is heard as the notes it was', () => {
  // Modelled on a real take: a quiet microphone, a scoop into the first note, a second
  // note that sags, everything a little flat and a last note that wobbles across a boundary.
  const frames = []
  let time = 0
  const add = (seconds, pitch, level = 0.012) => {
    const from = time
    for (const end = time + seconds; time < end - 1e-9; time += 0.015) {
      frames.push({ time, midi: typeof pitch === 'function' ? pitch((time - from) / seconds) : pitch, level })
    }
  }
  const rest = () => add(0.25, null, 0.001)
  rest()
  add(0.15, part => 57.9 - 3 * part, 0.025)
  add(0.1, 54.7)
  add(0.08, null, 0.006) // the voice fades for a moment without stopping
  add(0.2, 54.7, 0.009)
  rest()
  add(0.5, part => 52.8 + 1.4 * (1 - part) ** 2)
  rest()
  add(0.45, 52)
  rest()
  add(0.4, 47.8)
  rest()
  add(0.9, part => 49.55 + 0.25 * Math.sin(part * 40))
  const notes = segmentNotes(frames)
  assert.deepEqual(notes.map(note => note.midi), [55, 53, 52, 48, 50])
  assert.ok(Math.abs(notes[0].start - 0.25) < 0.03, 'the scoop is the start of the first note')
})

// I, V6/5, I in C major, as a right hand plays them: C–E–G(2) B–D–F–G(2) | C–E–G(4).
const chordSpec = { beats: 4, bars: 2, clef: 'treble', low: -1, high: 4 }
const cadence = [{ pitch: [0, 2, 4], beats: 2 }, { pitch: [-1, 1, 3, 4], beats: 2 }, { pitch: [0, 2, 4], beats: 4 }]
// A MIDI take of the cadence. `keys` replaces the keys of one chord by index, and
// each key of a chord goes down `spread` seconds after the one below it.
function playCadence({ keys = {}, spread = 0.02, late = {} } = {}) {
  const beat = 60 / 84
  let at = 0.4
  return cadence.flatMap((chord, index) => {
    const start = at + (late[index] ?? 0) * beat
    at += chord.beats * beat
    return (keys[index] ?? chord.pitch.map(midiOf)).map((midi, key) => ({ midi, start: start + key * spread, end: at - 0.05 }))
  })
}
const gradeCadence = take => gradeTake(cadence, take, { spec: chordSpec, tempo: 84 })
const chords = graded => graded.heard.map(bar => bar.map(note => [note.midis, note.beats]))

test('keys struck together are graded as the written chords', () => {
  const graded = gradeCadence(playCadence())
  assert.deepEqual(marks(graded), [[true, true], [true, true]])
  assert.deepEqual(chords(graded), [[[[60, 64, 67], 2], [[59, 62, 65, 67], 2]], [[[60, 64, 67], 4]]])
  // A chord rolled quickly from the bottom is still one chord, in whatever order the keys went down.
  assert.deepEqual(marks(gradeCadence(playCadence({ spread: 0.035 }))), [[true, true], [true, true]])
  assert.deepEqual(marks(gradeCadence(playCadence().reverse())), [[true, true], [true, true]])
})

test('a wrong or missing chord note fails pitch in its measure and is marked on the staff', () => {
  // F♯ for F in the second chord: only that notehead is marked.
  const wrong = gradeCadence(playCadence({ keys: { 1: [59, 62, 66, 67] } }))
  assert.deepEqual(marks(wrong), [[false, true], [true, true]])
  assert.deepEqual(wrong.heard[0][1], { midis: [59, 62, 66, 67], beats: 2, tied: false, flagged: false, off: [66] })
  // The G left out of the last chord: there is no wrong notehead, so the whole chord is marked.
  const thin = gradeCadence(playCadence({ keys: { 2: [60, 64] } }))
  assert.deepEqual(marks(thin), [[true, true], [false, true]])
  assert.deepEqual(thin.heard[1][0], { midis: [60, 64], beats: 4, tied: false, flagged: true, off: [] })
  // A chord moved to another octave is wrong at a keyboard.
  assert.deepEqual(marks(gradeCadence(playCadence({ keys: { 0: [48, 52, 55] } }))), [[false, true], [true, true]])
})

test('a chord played as separate notes is not the chord', () => {
  const broken = gradeCadence(playCadence({ spread: 0.3 }))
  assert.deepEqual(marks(broken).map(([pitch]) => pitch), [false, false])
  assert.ok(broken.heard.flat().every(note => note.midis.length <= 1))
})

test('chord rhythm is judged from when each chord begins', () => {
  const graded = gradeCadence(playCadence({ late: { 2: 1 } }))
  assert.deepEqual(marks(graded), [[true, false], [true, true]])
  assert.deepEqual(chords(graded)[0], [[[60, 64, 67], 2], [[59, 62, 65, 67], 2]])
  assert.deepEqual(graded.heard[1].map(note => [note.midis.length, note.beats, note.flagged]), [[0, 1, false], [3, 3, true]])
})

test('single notes that overlap at a MIDI keyboard stay a melody', () => {
  // Legato playing holds each key into the next note.
  const legato = perform().map(note => ({ ...note, end: note.end + 0.2 }))
  assert.deepEqual(marks(grade(legato, { checkReleases: false })), [[true, true], [true, true]])
  // A neighbouring key brushed along with the right one is heard as a wrong two-note chord.
  const brushed = perform()
  brushed.splice(1, 0, { midi: 61, start: brushed[0].start + 0.01, end: brushed[0].end })
  const graded = grade(brushed)
  assert.deepEqual(marks(graded), [[false, true], [true, true]])
  assert.deepEqual(graded.heard[0][0], { midis: [60, 61], beats: 1, tied: false, flagged: false, off: [61] })
})
