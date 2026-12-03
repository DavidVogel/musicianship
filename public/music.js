// Pitches are diatonic steps from middle C, negative below it. A rest has a null pitch.
// A chord, which only played phrases use, has a list of pitches from low to high.
// Durations are quarter-note beats.
export const durationNames = { 1: 'Quarter', 2: 'Half', 3: 'Dotted half', 4: 'Whole' }
// An exercise's spec gives its meter, length, clef and pitch limits. This is the default.
export const baseSpec = { beats: 3, bars: 2, clef: 'treble', low: 0, high: 4 }

const letters = 'CDEFGAB'
const semitones = [0, 2, 4, 5, 7, 9, 11]
const degree = pitch => ((pitch % 7) + 7) % 7
export function pitchLetter(pitch) {
  return letters[degree(pitch)]
}
export function pitchName(pitch) {
  return pitchLetter(pitch) + (4 + Math.floor(pitch / 7))
}
export const isRest = note => note.pitch === null
export const isChord = note => Array.isArray(note.pitch)
export const pitchesOf = note => isRest(note) ? [] : [note.pitch].flat()
export function noteName(note) {
  return isRest(note) ? 'rest' : (isChord(note) ? 'chord ' : '') + pitchesOf(note).map(pitchName).join(' ')
}
export function midiOf(pitch) {
  return 60 + 12 * Math.floor(pitch / 7) + semitones[degree(pitch)]
}
export function measures(notes, spec = baseSpec) {
  const bars = Array.from({ length: spec.bars }, () => [])
  let elapsed = 0
  for (const note of notes) {
    // Entered notes keep their measure when an earlier bar is shortened.
    const bar = note.measure ?? Math.min(spec.bars - 1, Math.floor(elapsed / spec.beats))
    bars[bar].push(note)
    elapsed += note.beats
  }
  return bars
}

export function beatCount(notes) {
  return notes.reduce((sum, note) => sum + note.beats, 0)
}

// New entries fill the earliest unfinished measure. While editing, the selected
// note's current beats are available for its replacement.
export function entrySpace(answer, selected, insertBefore = null, spec = baseSpec) {
  const bars = measures(answer, spec)
  const measure = insertBefore?.measure ?? selected?.measure ?? bars.findIndex(bar => beatCount(bar) < spec.beats)
  const room = measure < 0 ? 0 : spec.beats - beatCount(bars[measure]) + (selected?.beats ?? 0)
  return { measure, room }
}

// Keep the first segment's identity so existing selection and undo references survive.
export function splitHeldNote(answer, source, firstBeats) {
  const index = answer.indexOf(source)
  if (index < 0 || !Number.isInteger(firstBeats) || firstBeats < 1 || firstBeats >= source.beats) return null
  const tail = { ...source, beats: source.beats - firstBeats }
  source.beats = firstBeats
  answer.splice(index + 1, 0, tail)
  return tail
}

export function mergeAdjacentNotes(answer, selected, neighbor, spec = baseSpec) {
  if (!selected || !neighbor || selected.measure !== neighbor.measure) return null
  const bar = measures(answer, spec)[selected.measure]
  if (!bar) return null
  const a = bar.indexOf(selected)
  const b = bar.indexOf(neighbor)
  if (a < 0 || b < 0 || Math.abs(a - b) !== 1) return null
  const [first, second] = bar.slice(Math.min(a, b), Math.max(a, b) + 1)
  const note = { ...first, beats: first.beats + second.beats }
  answer.splice(answer.indexOf(second), 1)
  answer.splice(answer.indexOf(first), 1, note)
  return { note, mergedFrom: [first, second] }
}

// An unfinished measure is padded with silence only when a later measure has notes.
export function answerPlayback(answer, spec = baseSpec) {
  const bars = measures(answer, spec)
  const last = bars.findLastIndex(bar => bar.length)
  return bars.slice(0, last + 1).flatMap((bar, index) => {
    const gap = spec.beats - beatCount(bar)
    return index < last && gap > 0 ? [...bar, { pitch: null, beats: gap }] : bar
  })
}

function noteIssues(expected, actual, assessPitch) {
  // With a missing or extra attack, ordinal positions no longer line up.
  // Compare shared beat positions so later correct notes keep their normal ink.
  const starts = new Map()
  let beat = 0
  for (const note of expected) {
    starts.set(beat, note)
    beat += note.beats
  }
  beat = 0
  return actual.map((entered, i) => {
    const onset = beat
    beat += entered.beats
    const note = expected.length === actual.length ? expected[i] : starts.get(onset)
    if (!note) return `an extra note on beat ${onset + 1}`
    const issues = []
    const wrongKind = isRest(entered) !== isRest(note)
    if (wrongKind) issues.push(isRest(entered) ? 'a rest but should be a note' : 'a note but should be a rest')
    else if (assessPitch && entered.pitch !== note.pitch) issues.push(entered.pitch < note.pitch ? 'too low' : 'too high')
    if (entered.beats !== note.beats) issues.push(entered.beats < note.beats ? 'too short' : 'too long')
    return issues.join(wrongKind ? ', and ' : ' and ')
  })
}

export function grade(target, answer, { assessPitch = true, spec = baseSpec } = {}) {
  const submitted = measures(answer, spec)
  return measures(target, spec).map((bar, index) => {
    const actual = submitted[index]
    const matches = same => bar.length === actual.length && bar.every((n, i) => same(n, actual[i]))
    // Silence is part of the rhythm: a rest in place of a note is a rhythm error.
    const rhythm = matches((a, b) => a.beats === b.beats && isRest(a) === isRest(b))
    return {
      rhythm, pitch: assessPitch ? matches((a, b) => a.pitch === b.pitch) : null, count: bar.length === actual.length,
      noteIssues: noteIssues(bar, actual, assessPitch)
    }
  })
}

export function measureMatches({ rhythm, pitch }) {
  return rhythm && pitch !== false
}

export function measureFeedback(expected, actual, { count, rhythm, pitch, noteIssues }) {
  if (rhythm && pitch === null) return 'The rhythm matches.'
  if (rhythm && pitch) return 'Pitch and rhythm match.'
  const details = []
  if (!count) {
    const noteCount = notes => notes.length + (notes.length === 1 ? ' note' : ' notes')
    details.push(`You entered ${noteCount(actual)}. The ${pitch === null ? 'pattern' : 'melody'} has ${noteCount(expected)}.`)
  }
  if (pitch) details.push('The pitches match.')
  if (rhythm) details.push('The rhythm matches.')
  noteIssues.forEach((issue, i) => {
    if (issue) details.push(`Note ${i + 1} is ${issue}.`)
  })
  return details.join(' ')
}

export function skipHint(phrase, spec = baseSpec) {
  const landing = phrase.findIndex((note, i) => i > 0 && !isRest(note) && !isRest(phrase[i - 1]) && Math.abs(note.pitch - phrase[i - 1].pitch) === 2)
  if (landing < 0) return ''
  const from = phrase[landing - 1].pitch
  const to = phrase[landing].pitch
  const onset = beatCount(phrase.slice(0, landing))
  return `Sing ${to > from ? 'up' : 'down'} a third from ${pitchName(from)} to ${pitchName(to)}. Land on beat ${onset % spec.beats + 1} of measure ${Math.floor(onset / spec.beats) + 1}.`
}

// Preserve both bars so a missed attack can be heard in its original position.
export function rhythmFollowup(target, firstCheck) {
  const missedBars = firstCheck.flatMap((bar, index) => bar.rhythm ? [] : [index])
  if (!missedBars.length) return null
  return { missedBars, target: target.map(note => ({ pitch: isRest(note) ? null : 0, beats: note.beats })) }
}

// Every ordered way to fill one measure from the allowed note values.
export function barRhythms(beats, durations) {
  if (beats === 0) return [[]]
  return durations.filter(d => d <= beats).flatMap(d => barRhythms(beats - d, durations).map(rest => [d, ...rest]))
}

const pick = (list, random) => list[Math.floor(random() * list.length)]

// Generated rhythms close on one note that fills the last measure, or, with `openClose`,
// on any last measure whose final note lasts two beats or more. `keep` holds
// measure rhythms to reuse, indexed by measure. When `rests` lists rest lengths, one
// or two values become silent, never the opening note or the closing measure.
// Returns null when no value can take a rest, so the caller draws again.
function generateBars(spec, durations, { keep = [], rests = [], openClose = false }, random) {
  const choices = barRhythms(spec.beats, durations)
  const closes = openClose ? choices.filter(bar => bar.at(-1) >= 2) : [[spec.beats]]
  const bars = Array.from({ length: spec.bars }, (_, index) => keep[index]?.map(value => ({ ...value }))
    ?? pick(index === spec.bars - 1 ? closes : choices, random).map(beats => ({ beats, rest: false })))
  if (!rests.length) return bars
  const open = bars.flatMap((bar, index) => keep[index] || index === spec.bars - 1 ? [] : bar.filter((value, position) =>
    // No measure is silent throughout. A two-beat silence in 3/4 is written as two
    // quarter rests, which this level avoids.
    (index || position) && rests.includes(value.beats) && value.beats < spec.beats && !(value.beats === 2 && spec.beats === 3)))
  if (!open.length) return keep.some(Boolean) ? bars : null
  const count = Math.min(open.length, random() < 0.35 ? 2 : 1)
  for (let i = 0; i < count; i++) open.splice(Math.floor(random() * open.length), 1)[0].rest = true
  return bars
}

const rhythmKey = values => values.map(value => value.beats + (value.rest ? 'r' : '')).join()

// `least` is the fewest notes and rests a pattern may have.
export function generateRhythm(spec, durations, { previous, rests, openClose, least = 1 } = {}, random = Math.random) {
  const before = previous && rhythmKey(previous.map(note => ({ beats: note.beats, rest: isRest(note) })))
  let values
  do values = generateBars(spec, durations, { rests, openClose }, random)?.flat()
  while (!values || values.length < least || rhythmKey(values) === before)
  return values.map(({ beats, rest }) => ({ pitch: rest ? null : 0, beats }))
}

// A stepwise line that starts on a tonic-triad member and ends on a tonic inside
// the spec's range. It keeps its direction most of the time and rarely repeats a pitch.
// The line continues by step across a rest. Its pitches differ from those of `previous`
// and of every phrase in `avoid`. Kept measures count toward `least` as they are.
export function generateStepwisePhrase(spec, durations, { previous, avoid = [], keep, rests, openClose, least = 1 } = {}, random = Math.random) {
  const range = Array.from({ length: spec.high - spec.low + 1 }, (_, i) => spec.low + i)
  const tonics = range.filter(pitch => degree(pitch) === 0)
  const starts = range.filter(pitch => [0, 2, 4].includes(degree(pitch)))
  const taken = [previous, ...avoid].filter(Boolean).map(phrase => phrase.filter(note => !isRest(note)).map(note => note.pitch).join())
  const kept = keep?.some(Boolean)
  let values, line
  do {
    line = null
    values = generateBars(spec, durations, { keep, rests, openClose }, random)?.flat()
    if (!values || (!kept && values.length < least)) continue
    const steps = values.filter(value => !value.rest).length - 1
    const reach = starts.filter(start => tonics.some(tonic => Math.abs(tonic - start) <= steps))
    if (!reach.length) continue
    let pitch = pick(reach, random)
    const end = pick(tonics.filter(tonic => Math.abs(tonic - pitch) <= steps), random)
    let direction = pitch < end || pitch === spec.low ? 1 : -1
    line = [pitch]
    for (let left = steps - 1; left >= 0; left--) {
      const reachable = next => next >= spec.low && next <= spec.high && Math.abs(end - next) <= left
      const onward = pitch + direction
      const back = pitch - direction
      const options = []
      if (reachable(onward)) options.push(onward, onward, onward, onward, onward, onward)
      if (reachable(back)) options.push(back, back)
      if (reachable(pitch)) options.push(pitch)
      const next = pick(options, random)
      if (next !== pitch) direction = next > pitch ? 1 : -1
      pitch = next
      line.push(pitch)
    }
  } while (!line || taken.includes(line.join()))
  let sounding = 0
  return values.map(({ beats, rest }) => ({ pitch: rest ? null : line[sounding++], beats }))
}
