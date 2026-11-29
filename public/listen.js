// Turns microphone samples into notes. Nothing here keeps audio: each short window
// of samples is reduced to one pitch estimate and a loudness, then discarded.
const quietest = 0.008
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

// `frames` are { time, midi, level } estimates in order. Returns { midi, start, end } notes.
export function segmentNotes(frames, { shortest = 0.09, gap = 0.07 } = {}) {
  // A singer may sit consistently sharp or flat of the piano. Judge them against their own centre.
  const drift = frames.filter(frame => frame.midi !== null).map(frame => frame.midi - Math.round(frame.midi)).sort((a, b) => a - b)
  const centre = drift.length ? drift[Math.floor(drift.length / 2)] : 0
  const notes = []
  let open = null
  const close = end => {
    if (open && end - open.start >= shortest) notes.push({ midi: open.midi, start: open.start, end })
    open = null
  }
  for (const { time, midi, level } of frames) {
    const pitch = midi === null ? null : Math.round(midi - centre)
    if (open && pitch !== null && pitch !== open.midi) close(time)
    if (pitch === null) {
      if (open) {
        open.silentSince ??= time
        if (time - open.silentSince >= gap) close(open.silentSince)
        else if (level < open.dip.level) open.dip = { level, time }
      }
      continue
    }
    if (!open) {
      open = { midi: pitch, start: time, peak: level, dip: { level, time } }
      continue
    }
    open.silentSince = null
    // A repeated note shows as a drop in loudness followed by a new attack.
    if (level < open.dip.level) open.dip = { level, time }
    if (open.dip.level < 0.5 * open.peak && level > 1.6 * open.dip.level && level > 0.3 * open.peak) {
      const restart = open.dip.time
      close(restart)
      open = { midi: pitch, start: restart, peak: level, dip: { level, time } }
    } else if (level > open.peak) {
      open.peak = level
      open.dip = { level, time }
    }
  }
  if (open) close(open.silentSince ?? frames.at(-1).time)
  return notes
}
