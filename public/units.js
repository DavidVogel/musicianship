import { unitOne, unitTwo } from './skills.js'
import { generateRhythm, generateStepwisePhrase, isRest, measures } from './music.js'

// A unit supplies its skills and makes exercises. Each exercise is a target phrase
// with the spec (meter, length, clef and pitch limits) needed to draw, play and grade it.
const pick = list => list[Math.floor(Math.random() * list.length)]

// A stepwise melody in one of the unit's meters. Focused practice keeps the meter and the
// missed measures' rhythms. `reserved` is a phrase on show in another tab, which a new
// phrase must not repeat: a dictation would give itself away.
function stepwiseMelody({ meters, durations, rests, range, ...shape }) {
  return ({ previous, missedBars = [], reserved }) => {
    const keep = []
    if (missedBars.length) {
      const bars = measures(previous.target, previous.spec)
      for (const index of missedBars) keep[index] = bars[index].map(note => ({ beats: note.beats, rest: isRest(note) }))
    }
    const spec = { beats: missedBars.length ? previous.spec.beats : pick(meters), ...range }
    const avoid = reserved ? [reserved.target] : []
    return { target: generateStepwisePhrase(spec, durations, { previous: previous?.target, avoid, keep, rests, ...shape }), spec }
  }
}
function rhythmOnMiddleC({ meters, durations, rests, bars, ...shape }) {
  return ({ previous }) => {
    const spec = { beats: pick(meters), bars, clef: 'treble', low: 0, high: 0 }
    return { target: generateRhythm(spec, durations, { previous: previous?.target, rests, ...shape }), spec }
  }
}

// Two short measures leave room for few notes, so the last measure need not be one long
// note. `least` keeps a phrase from being too slight to sing or write.
const start = { meters: [3, 4], durations: [1, 2, 3, 4], openClose: true }
const first = {
  id: '1.1', title: 'The beat, the staff and', emphasis: 'five notes',
  summary: 'Start here if reading music is new to you. Count beats in three and in four, read five notes on the treble staff, then sing, play and write short phrases that move by step.',
  key: 'C major', meter: '3/4, 4/4', tempo: 84, skills: unitOne, durations: start.durations,
  staves: [{ clef: 'treble', low: 0, high: 4 }],
  newMelody: stepwiseMelody({ ...start, least: 4, range: { bars: 2, clef: 'treble', low: 0, high: 4 } }),
  newRhythm: rhythmOnMiddleC({ ...start, least: 3, bars: 2 })
}

// Quarter and half rests appear in generated phrases. Students may enter a rest of any length.
const grand = { meters: [2, 3, 4], durations: [1, 2, 3, 4], rests: [1, 2] }
const second = {
  id: '1.2', title: 'The grand staff, rests and', emphasis: 'longer phrases',
  summary: 'Add the bass clef, the rest of the C major scale, rests and 2/4, then read, sing, play and write four-measure phrases.',
  key: 'C major', meter: '2/4, 3/4, 4/4', tempo: 84, skills: unitTwo, durations: grand.durations, rests: grand.rests, letterNames: true,
  staves: [{ clef: 'treble', low: 0, high: 7 }, { clef: 'bass', low: -11, high: 0 }],
  newMelody: stepwiseMelody({ ...grand, range: { bars: 4, clef: 'treble', low: 0, high: 7 } }),
  newRhythm: rhythmOnMiddleC({ ...grand, bars: 4 }),
  // The left hand reads its own phrase. Unit 1.1 plays a phrase like the one it sings.
  newKeyboardPhrase: stepwiseMelody({ ...grand, range: { bars: 4, clef: 'bass', low: -7, high: -3 } })
}

export const units = [first, second]
