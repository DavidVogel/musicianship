import { isRest, measures, midiOf } from './music.js'

// Grades a sung or played take against the written phrase. A take is a list of
// sounded notes, { midi, start, end }, timed in seconds from any fixed moment.
const onsetSlack = beats => 0.35 + 0.1 * beats
const tempoRange = [0.6, 1.6]
const noteNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const midiName = midi => noteNames[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1)

// Pair written notes with performed ones in order, allowing wrong, missing and extra notes.
function align(written, performed) {
  const rows = written.length + 1
  const columns = performed.length + 1
  const cost = Array.from({ length: rows }, (_, i) => Array.from({ length: columns }, (_, j) => i ? (j ? 0 : i) : j))
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < columns; j++) {
      cost[i][j] = Math.min(cost[i - 1][j - 1] + (written[i - 1] === performed[j - 1] ? 0 : 1), cost[i - 1][j] + 1, cost[i][j - 1] + 1)
    }
  }
  const pairs = []
  let i = written.length
  let j = performed.length
  while (i || j) {
    if (i && j && cost[i][j] === cost[i - 1][j - 1] + (written[i - 1] === performed[j - 1] ? 0 : 1)) pairs.unshift([--i, --j])
    else if (i && cost[i][j] === cost[i - 1][j] + 1) pairs.unshift([--i, null])
    else pairs.unshift([null, --j])
  }
  return { pairs, cost: cost[written.length][performed.length] }
}

const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
const half = beats => Math.max(0.5, Math.round(beats * 2) / 2)

// Lay notes and the silences between them into measures. A value that crosses a
// barline or has no single symbol is written as tied notes.
function engrave(events, spec) {
  const limit = (spec.bars + 2) * spec.beats
  const bars = []
  let cursor = 0
  const put = (midi, beats, flagged) => {
    let left = Math.min(beats, limit - cursor)
    while (left > 0) {
      const within = cursor % spec.beats
      const room = Math.min(left, spec.beats - within)
      const sizes = midi !== null ? [4, 3, 2, 1.5, 1, 0.5] : spec.beats === 3 ? [1, 0.5] : [4, 2, 1, 0.5]
      const value = midi === null && room === spec.beats ? room : within % 1 ? 0.5 : sizes.find(size => size <= room)
      left -= value
      ;(bars[Math.floor(cursor / spec.beats)] ??= []).push({ midi, beats: value, tied: midi !== null && left > 0, flagged })
      cursor += value
    }
  }
  for (const { midi, at, beats, flagged } of events) {
    put(null, at - cursor)
    put(midi, beats, flagged)
  }
  put(null, Math.max(spec.bars, Math.ceil(cursor / spec.beats)) * spec.beats - cursor)
  return bars
}

// Write out what was heard at the student's own tempo, in the written octave. Timing
// the grader accepted is shown as written. Anything else snaps to the nearest half beat.
function transcribe(take, written, match, flagged, { spec, shift, secondsPerBeat, checkReleases }) {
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
    const event = { midi: note.midi - shift, at, beats, flagged: flagged.has(index) }
    at += span
    return event
  }), spec)
}

// `anyOctave` lets a singer take the whole phrase in another octave.
// `checkReleases` needs a source whose note endings are reliable: a voice or MIDI.
// `heard` is the take as measures of { midi, beats, tied, flagged }, with null for a rest.
export function gradeTake(target, take, { spec, tempo, anyOctave = false, checkReleases = true }) {
  const bars = measures(target, spec)
  const written = []
  bars.forEach((bar, measure) => {
    let beat = measure * spec.beats
    bar.forEach((note, index) => {
      if (!isRest(note)) written.push({ measure, beat, beats: note.beats, midi: midiOf(note.pitch), restAfter: bar[index + 1] && isRest(bar[index + 1]) ? bar[index + 1].beats : 0 })
      beat += note.beats
    })
  })
  const result = bars.map(() => ({ pitch: true, rhythm: true }))
  let best = null
  for (const shift of anyOctave ? [0, -12, 12, -24, 24] : [0]) {
    const attempt = align(written.map(note => note.midi + shift), take.map(note => note.midi))
    if (!best || attempt.cost < best.cost) best = { ...attempt, shift }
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
    if (heard.midi !== note.midi + shift) {
      result[measure].pitch = false
      flagged.add(p)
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
    heard: transcribe(take, written, match, flagged, { spec, shift, secondsPerBeat, checkReleases })
  }
}

export function takeFeedback({ pitch, rhythm }) {
  return pitch && rhythm ? 'Correct.' : `Compare the ${pitch ? 'rhythm' : rhythm ? 'pitches' : 'pitches and rhythm'}.`
}
