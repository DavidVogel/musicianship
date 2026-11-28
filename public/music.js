// Pitches are diatonic steps above middle C. Durations are quarter-note beats.
export const pitches = ['C', 'D', 'E', 'F', 'G']
export const midi = [60, 62, 64, 65, 67]
export const durations = ['Quarter', 'Half', 'Dotted half']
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

export function measures(notes) {
  const bars = [[], []]
  let elapsed = 0
  for (const note of notes) {
    // Entered notes keep their measure when an earlier bar is shortened.
    const bar = note.measure ?? (elapsed < 3 ? 0 : 1)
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
export function entrySpace(answer, selected, insertBefore = null) {
  const bars = measures(answer)
  const measure = insertBefore?.measure ?? selected?.measure ?? bars.findIndex(bar => beatCount(bar) < 3)
  const room = measure < 0 ? 0 : 3 - beatCount(bars[measure]) + (selected?.beats ?? 0)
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

export function mergeAdjacentNotes(answer, selected, neighbor) {
  if (!selected || !neighbor || selected.measure !== neighbor.measure) return null
  const bar = measures(answer)[selected.measure]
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

export function answerPlayback(answer) {
  const [first, second] = measures(answer)
  const gap = 3 - beatCount(first)
  if (second.length && gap > 0) return [...first, { pitch: null, beats: gap }, ...second]
  return [...first, ...second]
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
    if (assessPitch && entered.pitch !== note.pitch) issues.push(entered.pitch < note.pitch ? 'too low' : 'too high')
    if (entered.beats !== note.beats) issues.push(entered.beats < note.beats ? 'too short' : 'too long')
    return issues.join(' and ')
  })
}

export function grade(target, answer, { assessPitch = true } = {}) {
  const submitted = measures(answer)
  return measures(target).map((bar, index) => {
    const actual = submitted[index]
    const matches = key => bar.length === actual.length && bar.every((n, i) => n[key] === actual[i][key])
    return {
      rhythm: matches('beats'), pitch: assessPitch ? matches('pitch') : null, count: bar.length === actual.length,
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

export function skipHint(phrase) {
  const landing = phrase.findIndex((note, i) => i > 0 && Math.abs(note.pitch - phrase[i - 1].pitch) === 2)
  if (landing < 0) return ''
  const from = phrase[landing - 1].pitch
  const to = phrase[landing].pitch
  const onset = beatCount(phrase.slice(0, landing))
  return `Sing ${to > from ? 'up' : 'down'} a third from ${pitches[from]}4 to ${pitches[to]}4. Land on beat ${onset % 3 + 1} of measure ${Math.floor(onset / 3) + 1}.`
}

// Preserve both bars so a missed attack can be heard in its original position.
export function rhythmFollowup(target, firstCheck) {
  const missedBars = firstCheck.flatMap((bar, index) => bar.rhythm ? [] : [index])
  if (!missedBars.length) return null
  return { missedBars, target: target.map(({ beats }) => ({ pitch: 0, beats })) }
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
