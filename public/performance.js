import { isRest, measures, midiOf, pitchName } from './music.js'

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
const beatWord = beats => {
  const rounded = Math.max(0.5, Math.round(beats * 2) / 2)
  return rounded === 0.5 ? 'half a beat' : rounded === 1 ? 'a beat' : rounded + ' beats'
}

// `anyOctave` lets a singer take the whole phrase in another octave.
// `checkReleases` needs a source whose note endings are reliable: a voice or MIDI.
export function gradeTake(target, take, { spec, tempo, anyOctave = false, checkReleases = true }) {
  const bars = measures(target, spec)
  const written = []
  bars.forEach((bar, measure) => {
    let beat = measure * spec.beats
    bar.forEach((note, index) => {
      if (!isRest(note)) written.push({ measure, beat, beats: note.beats, midi: midiOf(note.pitch), name: pitchName(note.pitch), restAfter: bar[index + 1] && isRest(bar[index + 1]) ? bar[index + 1].beats : 0 })
      beat += note.beats
    })
  })
  const result = bars.map(() => ({ pitch: true, rhythm: true, issues: [] }))
  const miss = (measure, issue, { pitch = false, rhythm = false } = {}) => {
    if (pitch) result[measure].pitch = false
    if (rhythm) result[measure].rhythm = false
    result[measure].issues.push(issue)
  }
  let best = null
  for (const shift of anyOctave ? [0, -12, 12, -24, 24] : [0]) {
    const attempt = align(written.map(note => note.midi + shift), take.map(note => note.midi))
    if (!best || attempt.cost < best.cost) best = { ...attempt, shift }
  }
  const { pairs, shift } = best
  const played = new Map(pairs.filter(([w, p]) => w !== null && p !== null).map(([w, p]) => [w, take[p]]))

  // The student's own tempo is the typical ratio of their note spacing to the written spacing.
  const nominal = 60 / tempo
  const spacings = []
  for (let w = 0; w + 1 < written.length; w++) {
    if (played.has(w) && played.has(w + 1)) spacings.push((played.get(w + 1).start - played.get(w).start) / (written[w + 1].beat - written[w].beat))
  }
  const secondsPerBeat = spacings.length ? Math.min(nominal * tempoRange[1], Math.max(nominal * tempoRange[0], median(spacings))) : nominal

  let measure = 0
  for (const [w, p] of pairs) {
    if (w === null) {
      miss(measure, `an extra ${midiName(take[p].midi - shift)} was heard`, { pitch: true, rhythm: true })
      continue
    }
    const note = written[w]
    measure = note.measure
    if (p === null) {
      miss(measure, `${note.name} was not heard`, { pitch: true, rhythm: true })
      continue
    }
    const heard = take[p]
    if (heard.midi !== note.midi + shift) miss(measure, `${midiName(heard.midi - shift)} was heard where ${note.name} is written`, { pitch: true })
    const next = written[w + 1]
    if (next && played.has(w + 1)) {
      const gap = next.beat - note.beat
      const error = (played.get(w + 1).start - heard.start) / secondsPerBeat - gap
      if (Math.abs(error) > onsetSlack(gap)) miss(measure, `the note after ${note.name} came about ${beatWord(Math.abs(error))} ${error > 0 ? 'late' : 'early'}`, { rhythm: true })
    }
    if (checkReleases && note.restAfter && (heard.end - heard.start) / secondsPerBeat > note.beats + 0.6 * note.restAfter) {
      miss(measure, `${note.name} was held through the rest`, { rhythm: true })
    }
  }
  return { result, shift, tempo: Math.round(60 / secondsPerBeat) }
}

export function takeFeedback({ issues }) {
  if (!issues.length) return 'Correct.'
  const text = issues.join('; ')
  return text[0].toUpperCase() + text.slice(1) + '.'
}
