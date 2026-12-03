// Pitches are diatonic steps from middle C, negative below it. A rest has a null pitch.
// A chord, which only played phrases use, has a list of pitches from low to high.
// Durations are quarter-note beats.
export const pitches = ['C', 'D', 'E', 'F', 'G']
export const durationNames = { 1: 'Quarter', 2: 'Half', 3: 'Dotted half', 4: 'Whole' }
// An exercise's spec gives its meter, length, clef and pitch limits. Unit 1.1 is the default.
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
const contours = [
  [0, 1, 2, 4, 3], [2, 0, 1, 2, 3], [4, 2, 3, 2, 1],
  [0, 2, 3, 4, 3], [2, 4, 3, 2, 1], [4, 3, 2, 0, 1],
  [0, 1, 2, 3, 4, 2], [2, 1, 0, 2, 3, 4], [4, 2, 1, 0, 1, 2],
  [0, 2, 1, 0], [2, 4, 3, 2], [4, 3, 2, 0]
]
const meters = {
  4: [[1, 2, 1, 2], [2, 1, 2, 1], [1, 1, 1, 3], [3, 1, 1, 1]],
  5: [[1, 1, 1, 2, 1], [1, 1, 1, 1, 2], [1, 2, 1, 1, 1], [2, 1, 1, 1, 1]],
  6: [[1, 1, 1, 1, 1, 1]]
}
export const phrases = contours.flatMap(contour => meters[contour.length].map(rhythm =>
  contour.map((pitch, index) => ({ pitch, beats: rhythm[index] }))
))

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

// Draw each phrase once per cycle. Consecutive exercises use different pitch contours.
export function drawPhrase(used, previous, missedBars = [], reserved = null) {
  const sameContour = notes => previous && notes.map(n => n.pitch).join() === previous.map(n => n.pitch).join()
  const available = phrases.filter(p => p !== reserved && !sameContour(p))
  let pool = available.filter(p => !used.has(p))
  if (!pool.length) {
    used.clear()
    pool = available
  }
  if (missedBars.length) {
    const rhythm = bar => bar.map(note => note.beats).join()
    const source = measures(previous).map(rhythm)
    const related = pool.filter(phrase => {
      const bars = measures(phrase)
      return missedBars.every(index => rhythm(bars[index]) === source[index])
    })
    if (related.length) pool = related
  }
  const next = pool[Math.floor(Math.random() * pool.length)]
  used.add(next)
  return next
}

// Every way to divide three beats into quarter, half or dotted-half notes.
const rhythmBars = [[1, 1, 1], [1, 2], [2, 1], [3]]
const rhythms = rhythmBars.flatMap(first => rhythmBars.map(second =>
  [...first, ...second].map(beats => ({ pitch: 0, beats }))
))

export function drawRhythm(used, previous) {
  if (used.size === rhythms.length) used.clear()
  const pool = rhythms.filter(pattern => !used.has(pattern) && pattern !== previous)
  const next = pool[Math.floor(Math.random() * pool.length)]
  used.add(next)
  return next
}

// Every ordered way to fill one measure from the allowed note values.
export function barRhythms(beats, durations) {
  if (beats === 0) return [[]]
  return durations.filter(d => d <= beats).flatMap(d => barRhythms(beats - d, durations).map(rest => [d, ...rest]))
}

const pick = (list, random) => list[Math.floor(random() * list.length)]

// Generated rhythms close on one note that fills the last measure. `keep` holds
// measure rhythms to reuse, indexed by measure. When `rests` lists rest lengths, one
// or two values become silent, never the opening note or the closing measure.
// Returns null when no value can take a rest, so the caller draws again.
function generateBars(spec, durations, { keep = [], rests = [] }, random) {
  const choices = barRhythms(spec.beats, durations)
  const bars = Array.from({ length: spec.bars }, (_, index) => keep[index]?.map(value => ({ ...value }))
    ?? (index === spec.bars - 1 ? [spec.beats] : pick(choices, random)).map(beats => ({ beats, rest: false })))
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

export function generateRhythm(spec, durations, { previous, rests } = {}, random = Math.random) {
  const before = previous && rhythmKey(previous.map(note => ({ beats: note.beats, rest: isRest(note) })))
  let values
  do values = generateBars(spec, durations, { rests }, random)?.flat()
  while (!values || rhythmKey(values) === before)
  return values.map(({ beats, rest }) => ({ pitch: rest ? null : 0, beats }))
}

// A stepwise line that starts on a tonic-triad member and ends on a tonic inside
// the spec's range. It keeps its direction most of the time and rarely repeats a pitch.
// The line continues by step across a rest.
export function generateStepwisePhrase(spec, durations, { previous, keep, rests } = {}, random = Math.random) {
  const range = Array.from({ length: spec.high - spec.low + 1 }, (_, i) => spec.low + i)
  const tonics = range.filter(pitch => degree(pitch) === 0)
  const starts = range.filter(pitch => [0, 2, 4].includes(degree(pitch)))
  const before = previous?.filter(note => !isRest(note)).map(note => note.pitch).join()
  let values, line
  do {
    values = generateBars(spec, durations, { keep, rests }, random)?.flat()
    if (!values) continue
    const steps = values.filter(value => !value.rest).length - 1
    let pitch = pick(starts.filter(start => tonics.some(tonic => Math.abs(tonic - start) <= steps)), random)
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
  } while (!values || line.join() === before)
  let sounding = 0
  return values.map(({ beats, rest }) => ({ pitch: rest ? null : line[sounding++], beats }))
}
