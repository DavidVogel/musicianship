import { unitOne, unitTwo } from './skills.js'
import { baseSpec, drawPhrase, drawRhythm, generateRhythm, generateStepwisePhrase, isRest, measures } from './music.js'

// A unit supplies its skills and makes exercises. Each exercise is a target phrase
// with the spec (meter, length, clef and pitch limits) needed to draw, play and grade it.
const first = {
  id: '1.1', title: 'Pulse, pitch and', emphasis: 'short phrases',
  summary: 'Read and place notes on the treble staff, sing and play a phrase, write a melody by ear, or practice hearing rhythm on a single pitch.',
  key: 'C major', meter: '3/4', tempo: 84, skills: unitOne, durations: [1, 2, 3],
  staves: [{ clef: 'treble', low: 0, high: 4 }],
  newMelody({ used, previous, missedBars = [], reserved }) {
    return { target: drawPhrase(used, previous?.target, missedBars, reserved?.target), spec: baseSpec }
  },
  newRhythm({ used, previous }) {
    return { target: drawRhythm(used, previous?.target), spec: baseSpec }
  }
}

const meters = [2, 3, 4]
const pickMeter = () => meters[Math.floor(Math.random() * meters.length)]
const durations = [1, 2, 3, 4]
// Quarter and half rests appear in generated phrases. Students may enter a rest of any length.
const rests = [1, 2]

const second = {
  id: '1.2', title: 'The grand staff and', emphasis: 'simple meters',
  summary: 'Read both clefs, then sing, play and write four-measure stepwise phrases in two, three and four.',
  key: 'C major', meter: '2/4, 3/4, 4/4', tempo: 84, skills: unitTwo, durations, rests, letterNames: true,
  staves: [{ clef: 'treble', low: 0, high: 7 }, { clef: 'bass', low: -11, high: 0 }],
  newMelody({ previous, missedBars = [] }) {
    // Focused practice keeps the meter and the missed measures' rhythms.
    const keep = []
    if (missedBars.length) {
      const bars = measures(previous.target, previous.spec)
      for (const index of missedBars) keep[index] = bars[index].map(note => ({ beats: note.beats, rest: isRest(note) }))
    }
    const spec = { beats: missedBars.length ? previous.spec.beats : pickMeter(), bars: 4, clef: 'treble', low: 0, high: 7 }
    return { target: generateStepwisePhrase(spec, durations, { previous: previous?.target, keep, rests }), spec }
  },
  newRhythm({ previous }) {
    const spec = { beats: pickMeter(), bars: 4, clef: 'treble', low: 0, high: 0 }
    return { target: generateRhythm(spec, durations, { previous: previous?.target, rests }), spec }
  },
  // The left hand reads its own phrase. Unit 1.1 plays the sight-singing phrase.
  newKeyboardPhrase({ previous }) {
    const spec = { beats: pickMeter(), bars: 4, clef: 'bass', low: -7, high: -3 }
    return { target: generateStepwisePhrase(spec, durations, { previous: previous?.target, rests }), spec }
  }
}

export const units = [first, second]
