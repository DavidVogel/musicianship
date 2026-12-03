import { midiOf, pitchesOf } from './music.js'

let context
let voices = []
let request = 0
let timer
let preview = null
let previewRequest = 0

export const tempo = 84
const beat = 60 / tempo
export const audioContext = () => context

// Start unlocking Web Audio in the user gesture, before the first drag movement.
export async function prepareAudio() {
  context ??= new AudioContext()
  if (context.state !== 'running') await context.resume()
}

function soundTone(frequency, at, end) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.19, at + 0.018)
  gain.gain.exponentialRampToValueAtTime(0.09, end - 0.06)
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  oscillator.connect(gain).connect(context.destination)
  oscillator.onended = () => {
    oscillator.disconnect()
    gain.disconnect()
    if (preview?.oscillator === oscillator) preview = null
  }
  oscillator.start(at)
  oscillator.stop(end + 0.01)
  return { oscillator, gain }
}

function soundNote(pitch, at, end) {
  return soundTone(440 * 2 ** ((midiOf(pitch) - 69) / 12), at, end)
}

export function stopAudition() {
  ++previewRequest
  if (!preview) return
  const now = context.currentTime
  const level = preview.gain.gain
  const current = level.value
  level.cancelScheduledValues(now)
  level.setValueAtTime(current, now)
  level.linearRampToValueAtTime(0, now + 0.008)
  preview.oscillator.stop(now + 0.009)
  preview = null
}

export async function auditionPitch(pitch) {
  stopAudition()
  const token = previewRequest
  await prepareAudio()
  if (token !== previewRequest) return
  const now = context.currentTime
  preview = soundNote(pitch, now, now + 0.24)
}

export function stopAudio() {
  ++request
  clearTimeout(timer)
  stopAudition()
  for (const voice of voices) {
    try { voice.stop() } catch { /* The scheduled note has already ended. */ }
  }
  voices = []
}

function soundClicks(count, start) {
  for (let i = 0; i < count; i++) {
    const at = start + i * beat
    voices.push(soundTone(i === 0 ? 1000 : 750, at, at + 0.09).oscillator)
  }
}

// The metronome heard during a take. It is a short tick pitched far above anything sung
// or played, so the recorder can filter it out of what the microphone hears.
// Keep these frequencies well above `analysisCeiling`.
export const analysisCeiling = 1300
function soundTick(frequency, at) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.3, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.03)
  oscillator.connect(gain).connect(context.destination)
  oscillator.onended = () => {
    oscillator.disconnect()
    gain.disconnect()
  }
  oscillator.start(at)
  oscillator.stop(at + 0.035)
  return oscillator
}

// One measure of clicks before a recorded take. `onReady` runs a quarter second before
// the downbeat, after the last click has ended, so the microphone is open in time.
// `ticks` keeps the metronome going for that many beats of the take, until `stopAudio`.
export async function countIn(clicks, onReady, ticks = 0) {
  stopAudio()
  const token = request
  await prepareAudio()
  if (request !== token) return
  const start = context.currentTime + 0.04
  soundClicks(clicks, start)
  for (let i = 0; i < ticks; i++) voices.push(soundTick(i % clicks ? 3000 : 3800, start + (clicks + i) * beat))
  timer = setTimeout(() => { if (request === token) onReady() }, (clicks * beat - 0.21) * 1000)
}

// `countIn` is the number of clicks before the phrase, one measure's worth.
export async function play(notes, onEnd, clicks = 0) {
  stopAudio()
  const token = request
  await prepareAudio()
  if (request !== token) return
  const start = context.currentTime + 0.04
  let offset = 0
  if (clicks) {
    soundClicks(clicks, start)
    offset = clicks * beat
  }
  for (const note of notes) {
    const at = start + offset
    offset += note.beats * beat
    for (const pitch of pitchesOf(note)) voices.push(soundNote(pitch, at, start + offset - 0.045).oscillator)
  }
  timer = setTimeout(() => { if (request === token) { voices = []; onEnd() } }, (offset + 0.07) * 1000)
}
