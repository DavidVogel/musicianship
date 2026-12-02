import { detectPitch, segmentNotes } from './listen.js'

// Opens a microphone or MIDI input and returns the notes heard during one take.
// Only the notes leave this module. No audio or MIDI data is stored or sent anywhere.
let midiAccess = null
export const midiSupported = () => typeof navigator.requestMIDIAccess === 'function'
export const audioSupported = () => Boolean(navigator.mediaDevices?.getUserMedia)

// Microphone names are hidden by the browser until the student has allowed access once.
export async function listInputs() {
  let audio = []
  try {
    audio = (await navigator.mediaDevices.enumerateDevices())
      .filter(device => device.kind === 'audioinput' && device.deviceId && !['default', 'communications'].includes(device.deviceId))
      .map((device, index) => ({ id: device.deviceId, label: device.label || 'Microphone ' + (index + 1) }))
  } catch { /* The list stays empty and the default microphone is used. */ }
  const midi = midiAccess ? [...midiAccess.inputs.values()].map(input => ({ id: input.id, label: input.name || 'MIDI input' })) : []
  return { audio, midi }
}

export async function connectMidi(onChange) {
  if (!midiSupported()) throw Error('This browser cannot use MIDI keyboards. Record from the microphone instead.')
  try {
    midiAccess ??= await navigator.requestMIDIAccess()
  } catch {
    throw Error('MIDI access was blocked. Allow it in your browser’s site settings to record from a MIDI keyboard.')
  }
  midiAccess.onstatechange = onChange
}

async function openMicrophone(deviceId, context, ceiling) {
  const request = id => navigator.mediaDevices.getUserMedia({
    audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false }
  })
  let stream
  try {
    stream = await request(deviceId).catch(error => {
      // A remembered microphone may have been unplugged.
      if (deviceId && (error.name === 'OverconstrainedError' || error.name === 'NotFoundError')) return request('')
      throw error
    })
  } catch (error) {
    throw Error(error.name === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in your browser’s site settings to record.'
      : 'No microphone could be opened. Check that one is connected and try again.')
  }
  // Opening the microphone on a phone can suspend the audio that was already running.
  if (context.state !== 'running') await context.resume().catch(() => {})
  const source = context.createMediaStreamSource(stream)
  // Only the range of sung and played pitches is analysed. This removes the take's
  // metronome tick, which the microphone picks up from the speakers.
  const lowpass = [0, 1].map(() => Object.assign(context.createBiquadFilter(), { type: 'lowpass' }))
  for (const filter of lowpass) filter.frequency.value = ceiling
  const analyser = context.createAnalyser()
  analyser.fftSize = 2048
  // Safari on iPhone and iPad only runs nodes that lead to the speakers, so the
  // microphone is routed there through a silent gain. Nothing is played back.
  const silent = context.createGain()
  silent.gain.value = 0
  source.connect(lowpass[0]).connect(lowpass[1]).connect(analyser).connect(silent).connect(context.destination)
  const samples = new Float32Array(analyser.fftSize)
  const frames = []
  let timer = null
  const release = () => {
    clearInterval(timer)
    source.disconnect()
    silent.disconnect()
    for (const filter of lowpass) filter.disconnect()
    for (const track of stream.getTracks()) track.stop()
  }
  return {
    start() {
      const began = context.currentTime
      timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples)
        frames.push({ time: context.currentTime - began, ...detectPitch(samples, context.sampleRate) })
      }, 15)
    },
    stop() {
      release()
      return segmentNotes(frames)
    },
    cancel: release
  }
}

async function openMidi(deviceId) {
  await connectMidi(midiAccess?.onstatechange ?? null)
  const all = [...midiAccess.inputs.values()]
  const inputs = all.filter(input => !deviceId || input.id === deviceId)
  const used = inputs.length ? inputs : all
  if (!used.length) throw Error('No MIDI keyboard is connected. Connect one, or record from the microphone.')
  const notes = []
  const held = new Map()
  let began = null
  const seconds = stamp => (stamp - began) / 1000
  const listen = ({ data, timeStamp }) => {
    if (began === null) return
    const [status, key, velocity] = data
    const kind = status & 0xf0
    if (kind === 0x90 && velocity) held.set(key, { midi: key, start: seconds(timeStamp) })
    else if ((kind === 0x80 || kind === 0x90) && held.has(key)) {
      notes.push({ ...held.get(key), end: seconds(timeStamp) })
      held.delete(key)
    }
  }
  const release = () => { for (const input of used) input.removeEventListener('midimessage', listen) }
  for (const input of used) input.addEventListener('midimessage', listen)
  return {
    start() { began = performance.now() },
    stop() {
      release()
      for (const note of held.values()) notes.push({ ...note, end: seconds(performance.now()) })
      return notes.sort((a, b) => a.start - b.start)
    },
    cancel: release
  }
}

// `ceiling` is the highest frequency, in hertz, that the microphone analysis keeps.
export function openInput({ source, deviceId, ceiling }, context) {
  return source === 'midi' ? openMidi(deviceId) : openMicrophone(deviceId, context, ceiling)
}
