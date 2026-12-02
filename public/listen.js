// Turns microphone samples into notes. Nothing here keeps audio: each short window
// of samples is reduced to one pitch estimate and a loudness, then discarded.
// Below this a phone microphone with its processing turned off is still well clear of silence.
const quietest = 0.001
const clearEnough = 0.8

// Normalized autocorrelation (the McLeod pitch method). Returns the pitch as a
// fractional MIDI number, or null for silence and unpitched sound.
export function detectPitch(samples, sampleRate, { low = 65, high = 1100 } = {}) {
  let energy = 0
  for (const sample of samples) energy += sample * sample
  const level = Math.sqrt(energy / samples.length)
  if (level < quietest) return { midi: null, level }
  const shortest = Math.floor(sampleRate / high)
  const longest = Math.min(Math.ceil(sampleRate / low), samples.length - 1)
  const strength = new Float32Array(longest + 2)
  for (let lag = shortest - 1; lag <= longest + 1; lag++) {
    let product = 0
    let power = 0
    for (let i = 0; i + lag < samples.length; i++) {
      product += samples[i] * samples[i + lag]
      power += samples[i] * samples[i] + samples[i + lag] * samples[i + lag]
    }
    strength[lag] = power ? 2 * product / power : 0
  }
  const peaks = []
  for (let lag = shortest; lag <= longest; lag++) {
    if (strength[lag] > 0 && strength[lag] > strength[lag - 1] && strength[lag] >= strength[lag + 1]) peaks.push(lag)
  }
  if (!peaks.length) return { midi: null, level }
  const strongest = Math.max(...peaks.map(lag => strength[lag]))
  if (strongest < clearEnough) return { midi: null, level }
  // The first strong peak is the fundamental. Later ones are its multiples.
  const lag = peaks.find(candidate => strength[candidate] >= 0.9 * strongest)
  const [before, at, after] = [strength[lag - 1], strength[lag], strength[lag + 1]]
  const curve = before - 2 * at + after
  const period = lag + (curve ? (before - after) / (2 * curve) : 0)
  return { midi: 69 + 12 * Math.log2(sampleRate / period / 440), level }
}

const middle = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]

// A singer may sit consistently sharp or flat of the piano. Find the offset, within a
// quarter tone either way, that puts their notes closest to the keys.
function tuningOffset(runs) {
  let best = { offset: 0, miss: Infinity }
  for (let step = 0; step < 20; step++) {
    // Try the smallest offsets first so an in-tune take is left alone.
    const offset = (step % 2 ? -1 : 1) * Math.ceil(step / 2) * 0.05
    const miss = runs.reduce((sum, run) => sum + (run.end - run.start) * Math.abs(run.pitch - offset - Math.round(run.pitch - offset)), 0)
    if (miss < best.miss - 1e-9) best = { offset, miss }
  }
  return best.offset
}

// `frames` are { time, midi, level } estimates in order. Returns { midi, start, end } notes.
// A note is a stretch where the pitch stays near one centre. Scoops, glides and wobbles
// shorter than `shortest` belong to the note they lead into, not to notes of their own.
export function segmentNotes(frames, { shortest = 0.18, blip = 0.09, gap = 0.1, drift = 0.6, sameNote = 0.75, settle = 0.06 } = {}) {
  const levels = frames.filter(frame => frame.midi !== null).map(frame => frame.level).sort((a, b) => a - b)
  if (!levels.length) return []
  // Microphones differ widely in level, so quiet is judged against the take itself.
  const gate = 0.1 * levels[Math.floor(0.9 * (levels.length - 1))]
  const runs = []
  let open = null
  let turn = null
  const begin = (start, joined, level) => {
    open = { start, end: start, pitches: [], joined, peak: level, dip: { level, time: start } }
    runs.push(open)
    turn = null
  }
  for (const { time, midi, level } of frames) {
    if (open && level < open.dip.level) open.dip = { level, time }
    if (midi === null || level < gate) {
      if (open && time - open.end > gap) open = null
      continue
    }
    if (!open) begin(time, false, level)
    else if (Math.abs(midi - middle(open.pitches)) > drift) {
      // The pitch has left the note. It starts a new one once it holds still.
      if (!turn) turn = { since: time, from: time, pitches: [] }
      else if (Math.abs(midi - middle(turn.pitches)) > drift / 2) Object.assign(turn, { from: time, pitches: [] })
      turn.pitches.push(midi)
      if (time - turn.from < settle) continue
      const { since, pitches } = turn
      open.end = since
      begin(since, true, level)
      open.pitches.push(...pitches.slice(0, -1))
    } else {
      turn = null
      // A repeated note shows as a drop in loudness followed by a new attack.
      if (open.dip.level < 0.5 * open.peak && level > 1.6 * open.dip.level && level > 0.5 * open.peak) {
        const restart = open.dip.time
        open.end = restart
        begin(restart, false, level)
      } else if (level > open.peak) {
        open.peak = level
        open.dip = { level, time }
      }
    }
    open.pitches.push(midi)
    open.end = time
  }
  // Singers slide into a note, so its pitch is read from where it settles.
  const settled = pitches => middle(pitches.slice(Math.floor(pitches.length / 3)))
  const kept = []
  runs.forEach((run, index) => {
    const next = runs[index + 1]
    const last = kept.at(-1)
    run.pitch = settled(run.pitches)
    if (run.end - run.start < shortest) {
      if (next?.joined) Object.assign(next, { start: run.start, joined: run.joined })
      else if (run.joined && last) last.end = run.end
      else if (run.end - run.start >= blip) kept.push(run)
    } else if (run.joined && last && Math.abs(run.pitch - last.pitch) < sameNote) {
      // One note that sagged or rose by less than a clear half step.
      last.pitches.push(...run.pitches)
      Object.assign(last, { end: run.end, pitch: settled(last.pitches) })
    } else kept.push(run)
  })
  const offset = tuningOffset(kept)
  const notes = []
  for (const run of kept) {
    const midi = Math.round(run.pitch - offset)
    const last = notes.at(-1)
    if (run.joined && last?.midi === midi) last.end = run.end
    else notes.push({ midi, start: run.start, end: run.end })
  }
  return notes
}
