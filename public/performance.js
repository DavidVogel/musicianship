import { isRest, measures, midiOf, pitchesOf } from './music.js'

// Grades a sung or played take against the written phrase. A take is a list of
// sounded notes, { midi, start, end }, timed in seconds from any fixed moment.
// Written notes and chords, and what was struck, are compared as lists of MIDI numbers.
const onsetSlack = beats => 0.35 + 0.1 * beats
const tempoRange = [0.6, 1.6]
const noteNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const midiName = midi => noteNames[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1)

// Keys that go down within this many seconds of each other, while the first is still held, are one chord.
const together = 0.12
// Only a source that hears several notes at once, a MIDI keyboard, yields overlapping notes.
function strikes(take) {
  const struck = []
  for (const note of [...take].sort((a, b) => a.start - b.start)) {
    const last = struck.at(-1)
    if (last && note.start - last.start <= together && note.start < last.end) {
      if (!last.midis.includes(note.midi)) last.midis.push(note.midi)
      last.end = Math.max(last.end, note.end)
    } else struck.push({ midis: [note.midi], start: note.start, end: note.end })
  }
  for (const strike of struck) strike.midis.sort((a, b) => a - b)
  return struck
}

const same = (a, b) => a.length === b.length && a.every((midi, index) => midi === b[index])
// A chord with some of the right notes is a nearer match than one with none.
function mismatch(a, b) {
  if (same(a, b)) return 0
  const shared = a.filter(midi => b.includes(midi)).length
  return 1 - 0.5 * shared / (a.length + b.length - shared)
}

// Pair written notes with performed ones in order, allowing wrong, missing and extra notes.
function align(written, performed) {
  const rows = written.length + 1
  const columns = performed.length + 1
  const cost = Array.from({ length: rows }, (_, i) => Array.from({ length: columns }, (_, j) => i ? (j ? 0 : i) : j))
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < columns; j++) {
      cost[i][j] = Math.min(cost[i - 1][j - 1] + mismatch(written[i - 1], performed[j - 1]), cost[i - 1][j] + 1, cost[i][j - 1] + 1)
    }
  }
  const pairs = []
  let i = written.length
  let j = performed.length
  while (i || j) {
    if (i && j && cost[i][j] === cost[i - 1][j - 1] + mismatch(written[i - 1], performed[j - 1])) pairs.unshift([--i, --j])
    else if (i && cost[i][j] === cost[i - 1][j] + 1) pairs.unshift([--i, null])
    else pairs.unshift([null, --j])
  }
  return { pairs, cost: cost[written.length][performed.length] }
}

// Of two middle values the quicker is taken: a hesitation is more common than a rush.
const median = values => values.sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)]
const half = beats => Math.max(0.5, Math.round(beats * 2) / 2)

// Lay notes and the silences between them into measures. A value that crosses a
// barline or has no single symbol is written as tied notes.
function engrave(events, spec) {
  const limit = (spec.bars + 2) * spec.beats
  const bars = []
  let cursor = 0
  const put = (beats, { midis = [], flagged = false, off = [] } = {}) => {
    const rest = !midis.length
    let left = Math.min(beats, limit - cursor)
    while (left > 0) {
      const within = cursor % spec.beats
      const room = Math.min(left, spec.beats - within)
      const sizes = !rest ? [4, 3, 2, 1.5, 1, 0.5] : spec.beats === 3 ? [1, 0.5] : [4, 2, 1, 0.5]
      const value = rest && room === spec.beats ? room : within % 1 ? 0.5 : sizes.find(size => size <= room)
      left -= value
      ;(bars[Math.floor(cursor / spec.beats)] ??= []).push({ midis, beats: value, tied: !rest && left > 0, flagged, off })
      cursor += value
    }
  }
  for (const event of events) {
    put(event.at - cursor)
    put(event.beats, event)
  }
  put(Math.max(spec.bars, Math.ceil(cursor / spec.beats)) * spec.beats - cursor)
  return bars
}

// Write out what was heard at the student's own tempo, in the written octave. Timing
// the grader accepted is shown as written. Anything else snaps to the nearest half beat.
function transcribe(take, written, match, flagged, off, { spec, shift, secondsPerBeat, checkReleases }) {
  if (!take.length) return []
  const writtenAt = new Map([...match].map(([w, p]) => [p, w]))
  const gaps = take.slice(1).map((note, index) => {
    const raw = (note.start - take[index].start) / secondsPerBeat
    const w = writtenAt.get(index)
    if (w === undefined || writtenAt.get(index + 1) !== w + 1) return half(raw)
    const gap = written[w + 1].beat - written[w].beat
    if (Math.abs(raw - gap) <= onsetSlack(gap)) return gap
    return half(raw) === gap ? gap + Math.sign(raw - gap) * 0.5 : half(raw)
  })
  const anchor = take.findIndex((_, index) => writtenAt.has(index))
  let at = anchor < 0 ? 0 : Math.max(0, written[writtenAt.get(anchor)].beat - gaps.slice(0, anchor).reduce((sum, gap) => sum + gap, 0))
  return engrave(take.map((note, index) => {
    const span = gaps[index] ?? Infinity
    const held = (note.end - note.start) / secondsPerBeat
    const model = written[writtenAt.get(index)]
    // A written value stands when the note was held for at least half of it and not through a rest.
    const asWritten = model && model.beats <= span && (!checkReleases ||
      (held >= 0.5 * model.beats && (span === Infinity || held <= model.beats + 0.6 * model.restAfter)))
    const beats = asWritten ? model.beats
      : span === Infinity ? Math.max(1, Math.round(held))
        : !checkReleases || span - held < 0.75 ? span : Math.min(span - 0.5, half(held))
    const event = { midis: note.midis.map(midi => midi - shift), at, beats, flagged: flagged.has(index), off: off.get(index) ?? [] }
    at += span
    return event
  }), spec)
}

// `anyOctave` lets a singer take the whole phrase in another octave.
// `checkReleases` needs a source whose note endings are reliable: a voice or MIDI.
// `heard` is the take as measures of { midis, beats, tied, flagged, off }. A rest has no
// midis. `off` lists the wrong notes of a chord that also has right ones.
export function gradeTake(target, sounded, { spec, tempo, anyOctave = false, checkReleases = true }) {
  const take = strikes(sounded)
  const bars = measures(target, spec)
  const written = []
  bars.forEach((bar, measure) => {
    let beat = measure * spec.beats
    bar.forEach((note, index) => {
      if (!isRest(note)) written.push({ measure, beat, beats: note.beats, midis: pitchesOf(note).map(midiOf).sort((a, b) => a - b), restAfter: bar[index + 1] && isRest(bar[index + 1]) ? bar[index + 1].beats : 0 })
      beat += note.beats
    })
  })
  const result = bars.map(() => ({ pitch: true, rhythm: true }))
  // When no octave matches better than another, as when every note is wrong, the
  // take is read in the octave nearest to where it was sung.
  const middle = notes => notes.length ? median(notes.flatMap(note => note.midis)) : 0
  const apart = shift => take.length ? Math.abs(middle(take) - middle(written) - shift) : Math.abs(shift)
  let best = null
  for (const shift of anyOctave ? [0, -12, 12, -24, 24] : [0]) {
    const attempt = align(written.map(note => note.midis.map(midi => midi + shift)), take.map(strike => strike.midis))
    const nearer = best && Math.abs(attempt.cost - best.cost) < 1e-9 && apart(shift) < apart(best.shift)
    if (!best || attempt.cost < best.cost - 1e-9 || nearer) best = { ...attempt, shift }
  }
  const { pairs, shift } = best
  const match = new Map(pairs.filter(([w, p]) => w !== null && p !== null))
  const played = w => take[match.get(w)]

  // The student's own tempo is the typical ratio of their note spacing to the written spacing.
  const nominal = 60 / tempo
  const spacings = []
  for (let w = 0; w + 1 < written.length; w++) {
    if (match.has(w) && match.has(w + 1)) spacings.push((played(w + 1).start - played(w).start) / (written[w + 1].beat - written[w].beat))
  }
  const secondsPerBeat = spacings.length ? Math.min(nominal * tempoRange[1], Math.max(nominal * tempoRange[0], median(spacings))) : nominal

  // Heard notes that differ from the page: extra, off pitch, or entering early or late.
  const flagged = new Set()
  const off = new Map()
  let measure = 0
  for (const [w, p] of pairs) {
    if (w !== null) measure = written[w].measure
    if (w === null || p === null) {
      // An extra or missing note.
      result[measure] = { pitch: false, rhythm: false }
      if (p !== null) flagged.add(p)
      continue
    }
    const note = written[w]
    const heard = take[p]
    const asked = note.midis.map(midi => midi + shift)
    if (!same(heard.midis, asked)) {
      result[measure].pitch = false
      const wrong = heard.midis.filter(midi => !asked.includes(midi))
      // A chord that is partly right shows only its wrong notes in red.
      if (wrong.length && wrong.length < heard.midis.length) off.set(p, wrong.map(midi => midi - shift))
      else flagged.add(p)
    }
    if (match.has(w + 1)) {
      const gap = written[w + 1].beat - note.beat
      if (Math.abs((played(w + 1).start - heard.start) / secondsPerBeat - gap) > onsetSlack(gap)) {
        result[measure].rhythm = false
        flagged.add(match.get(w + 1))
      }
    }
    if (checkReleases && note.restAfter && (heard.end - heard.start) / secondsPerBeat > note.beats + 0.6 * note.restAfter) {
      result[measure].rhythm = false
      flagged.add(p)
    }
  }
  return {
    result, shift, tempo: Math.round(60 / secondsPerBeat),
    heard: transcribe(take, written, match, flagged, off, { spec, shift, secondsPerBeat, checkReleases })
  }
}

export function takeFeedback({ pitch, rhythm }) {
  return pitch && rhythm ? 'Correct.' : `Compare the ${pitch ? 'rhythm' : rhythm ? 'pitches' : 'pitches and rhythm'}.`
}
