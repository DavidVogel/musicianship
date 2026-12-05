import { newStaffRound, renderStaffReading, staffRecord } from './staff-reading.js'
import { lessonClip, renderLesson } from './lesson.js'
import { units } from './units.js'
import { currentLearner, onProgress, saveResult, startAccount } from './account.js'
import { progressHtml } from './mastery.js'
import { homeHtml } from './home.js'
import { homeArt } from './home-art.js'
import { buildIndex, search } from './search.js'
import { firstResult } from './progress.js'
import { gradeTake, midiName, takeFeedback } from './performance.js'
import { connectMidi, listInputs, midiSupported, openInput } from './recorder.js'
import { answerPlayback, beatCount, durationNames, entrySpace, grade, isChord, isRest, noteName, measureMatches, measureFeedback, measures, mergeAdjacentNotes, pitchLetter, pitchName, skipHint, rhythmFollowup, splitHeldNote } from './music.js'
import { displayHeard, displayStaff, durationIcon } from './staff.js'
import { analysisCeiling, audioContext, auditionPitch, countIn, play, prepareAudio, stopAudio, stopAudition, tempo } from './audio.js'

const stages = document.querySelector('#stages')
const exercise = document.querySelector('#exercise')
const audioStatus = document.querySelector('#audio-status')
const numberWords = { 2: 'two', 3: 'three', 4: 'four' }
// Every tab has an address: none for Home, #progress, and #<unit>/<tab> inside a unit.
// The browser's Back and Forward buttons move between the tabs that were visited.
const tabs = ['lesson', 'staff', 'sing', 'keyboard', 'dictate', 'rhythm', 'reference']
// The lesson and the reference are pages to read. The tabs between them are practice.
const isReading = () => stage === 'lesson' || stage === 'reference'
function placeAt(hash) {
  if (hash === '#progress') return { view: 'progress' }
  const [id, tab] = hash.slice(1).split('/')
  const found = units.find(candidate => candidate.id === id)
  return found ? { view: 'unit', unit: found, stage: tabs.includes(tab) ? tab : null } : { view: 'home' }
}
const arrival = placeAt(location.hash)
let unit = arrival.unit ?? units[0]
// Home and Progress sit beside the units and replace the unit while they are open.
// A visit with no unit in the address starts on Home.
let view = arrival.view
let progress = { status: 'loading' }

// An exercise is a target phrase with the spec that draws, plays and grades it.
function practiceDraft({ target, spec }) {
  // Keep entry order separately so undo works for notes inserted mid-measure.
  return { target, spec, answer: [], entryOrder: [], duration: 1, rest: false, savedAttempt: null, hasCheckedAnswer: false }
}

function staffRound(previous) {
  // Unit 1.1 rounds name no skill so they keep their original history records.
  return newStaffRound(previous, { staves: unit.staves, letterNames: unit.letterNames, skill: unit === units[0] ? null : unit.skills.staff.id })
}

// A sung or played phrase. `check` holds the latest graded take. Only the first take is saved.
function performanceDraft(phrase) {
  return { ...phrase, check: null, takes: 0, savedAttempt: null, error: '' }
}
function singingDraft(previous, reserved) {
  return performanceDraft(unit.newMelody({ previous, reserved }))
}
// Units without their own keyboard phrase draw one from the unit's melodies.
function keyboardDraft(previous, reserved) {
  return performanceDraft(unit.newKeyboardPhrase?.({ previous }) ?? unit.newMelody({ previous, reserved }))
}

function freshDrafts() {
  const sing = singingDraft()
  return {
    staff: staffRound(),
    sing, keyboard: keyboardDraft(sing),
    dictate: practiceDraft(unit.newMelody({ previous: sing })),
    rhythm: practiceDraft(unit.newRhythm({}))
  }
}

// A unit opens on its lesson the first time and on the tab last used after that.
const practiceStages = tabs.slice(1, -1)
const stageKey = 'musicianship.stage.v1'
let lastStages = {}
try { lastStages = JSON.parse(localStorage.getItem(stageKey)) ?? {} } catch { /* Every unit opens on its lesson. */ }
const openingStage = () => practiceStages.includes(lastStages[unit.id]) ? lastStages[unit.id] : 'lesson'
let drafts = freshDrafts()
let stage = arrival.stage ?? openingStage()
let selected = null
let insertBefore = null
let playing = ''
let playbackId = 0
// The take being recorded, if any, and where recordings come from.
let take = null
let inputs = { audio: [], midi: [] }
const inputKey = 'musicianship.inputs.v1'
let inputChoice = { source: 'audio', audio: '', midi: '', metronome: false }
try { inputChoice = { ...inputChoice, ...JSON.parse(localStorage.getItem(inputKey)) } } catch { /* Start from the defaults. */ }
const isPerformance = () => stage === 'sing' || stage === 'keyboard'
const escapeHtml = text => text.replace(/[&<>"]/g, mark => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[mark])

// The focused exercise belongs to its source melody. The rhythm tab keeps its own draft.
function isRhythmStage() {
  return stage === 'rhythm' || stage === 'followup'
}
function currentDraft() {
  return stage === 'followup' ? drafts.dictate.followup : drafts[stage]
}
// The rhythm follow-up belongs to the dictation tab and shares its address.
function address() {
  if (view === 'home') return location.pathname + location.search
  return view === 'progress' ? '#progress' : `#${unit.id}/${stage === 'followup' ? 'dictate' : stage}`
}
// A move the student made adds a step to the browser's history. Anything else corrects the address in place.
function record(push = false) {
  const next = address()
  if (next.startsWith('#') ? next === location.hash : !location.hash) return
  history[push ? 'pushState' : 'replaceState'](null, '', next)
}
function showStage(nextStage, push = true) {
  selected = null
  insertBefore = null
  stage = nextStage
  if (stage !== 'followup') {
    lastStages[unit.id] = stage
    try { localStorage.setItem(stageKey, JSON.stringify(lastStages)) } catch { /* The choice lasts for this visit. */ }
  }
  render()
  record(push)
  document.querySelector('#exercise-title').focus()
}

function button(action, label, options = '') {
  return `<button type="button" data-action="${action}" ${options}>${label}</button>`
}
function clip(action, label) {
  return button(action, playing === action ? '■ Stop' : '▷ ' + label,
    `data-play-label="${label}" class="btn ${playing === action ? 'playing' : ''}"`)
}
function cancelTake() {
  if (!take) return
  clearTimeout(take.timer)
  take.input?.cancel()
  take = null
}
function closeAudio() {
  cancelTake()
  ++playbackId
  stopAudio()
  playing = ''
  audioStatus.textContent = ''
}
function renderStages() {
  const tab = stage === 'followup' ? 'dictate' : stage
  const { skills } = unit
  stages.innerHTML = [['lesson', 'Lesson'], ['staff', skills.staff.title], ['sing', skills.singing.title], ['keyboard', skills.keyboard.title], ['dictate', skills.melody.title], ['rhythm', skills.rhythm.title], ['reference', 'Reference']].map(([id, title]) =>
    button(id, title, `class="stage" ${id === tab ? 'aria-current="step"' : ''}`)
  ).join('')
}
const pages = {
  home: {
    label: 'Musicianship', tail: 'Start here', title: 'Read, hear and <i>perform music</i>', name: 'Home',
    summary: 'A course in musicianship for students aged 13 and up. Each unit teaches a little theory, then trains you to read it, hear it, sing it, play it and write it down.'
  },
  progress: {
    label: 'Progress', tail: 'All units', title: 'Your <i>progress</i>', name: 'Your progress',
    summary: 'Each skill moves from practicing to mastered on your recent results. A unit is complete when all of its skills are mastered.'
  }
}
const progressIcon = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 14V9h3v5zm4.5 0V5h3v9zM11 14V2h3v12z" fill="currentColor"/></svg>'
function renderUnit() {
  const page = pages[view]
  const current = on => on ? 'aria-current="true"' : ''
  document.title = (page ? page.name : `${unit.title} ${unit.emphasis}`) + ' · Musicianship'
  document.querySelector('#units').innerHTML = button('home', 'Home', `class="stage" ${current(view === 'home')}`) +
    units.map(({ id }) => button('unit-' + id, 'Unit ' + id, `class="stage" ${current(view === 'unit' && id === unit.id)}`)).join('') +
    button('progress', progressIcon + 'Progress', `class="progress-tab" ${current(view === 'progress')}`)
  document.querySelector('#unit-label').textContent = page ? page.label : 'Unit ' + unit.id
  document.querySelector('#unit-tail').textContent = page ? page.tail : 'Level 1: Fundamentals'
  document.querySelector('#unit-title').innerHTML = page ? page.title : `${unit.title} <i>${unit.emphasis}</i>`
  document.querySelector('#unit-summary').textContent = page ? page.summary : unit.summary
  document.querySelector('#unit-key').textContent = unit.key
  document.querySelector('#unit-meter').textContent = unit.meter
  document.querySelector('#unit-tempo').textContent = '♩ = ' + unit.tempo
  document.querySelector('.metadata').hidden = Boolean(page)
  document.querySelector('#lesson').hidden = Boolean(page)
  document.querySelector('#home').hidden = view !== 'home'
  const picture = document.querySelector('#home-art')
  picture.hidden = view !== 'home'
  if (view === 'home' && !picture.innerHTML) picture.innerHTML = homeArt()
  document.querySelector('#progress').hidden = view !== 'progress'
}
function renderProgress() {
  document.querySelector('#progress-map').innerHTML = progressHtml(units, progress)
}
// The staff is measured when drawn, so the lesson renders only while it is visible.
function showView() {
  renderUnit()
  if (view === 'progress') renderProgress()
  else if (view === 'home') document.querySelector('#home').innerHTML = homeHtml(units, button)
  else render()
}
function startUnit(opening = openingStage()) {
  closeAudio()
  drafts = freshDrafts()
  selected = null
  insertBefore = null
  stage = opening
  showView()
}
// Returning from the Progress tab to the same unit keeps its drafts.
function openUnit(next) {
  const changed = next !== unit
  unit = next
  view = 'unit'
  if (changed) startUnit()
  else showView()
}
function openPage(page) {
  closeAudio()
  view = page
  showView()
}
// Show the place the address names, as after Back or Forward.
function showPlace(place) {
  if (place.view !== 'unit') {
    if (view !== place.view) openPage(place.view)
    document.querySelector('#unit-title').focus()
  } else {
    if (place.unit !== unit || view !== 'unit') openUnit(place.unit)
    showStage(place.stage ?? openingStage(), false)
  }
  record()
}
function audioError() {
  audioStatus.classList.remove('sr-only')
  audioStatus.textContent = 'Audio could not start. Check your browser’s audio settings and try again.'
}

function prepareDragAudio() {
  // Replacing the staff here would discard its captured pointer.
  const control = exercise.querySelector('.btn.playing')
  closeAudio()
  if (control) {
    control.textContent = '▷ ' + control.dataset.playLabel
    control.classList.remove('playing')
  }
  void prepareAudio().catch(audioError)
}

// A merge temporarily replaces both original note objects. Their earlier entries
// become available to undo again when the original notes are restored.
function latestEntry(answer, entryOrder) {
  return entryOrder.findLast(entry => answer.includes(entry.note))
}

function hasRoomToUnmerge(answer, entry, spec) {
  return !entry?.mergedFrom || beatCount(entry.mergedFrom) <= entrySpace(answer, entry.note, null, spec).room
}

function removeNote(answer, entryOrder, note) {
  answer.splice(answer.indexOf(note), 1)
  entryOrder.splice(entryOrder.findIndex(entry => entry.note === note), 1)
}

function feedback(result, target, answer, spec) {
  if (!result) return ''
  const correct = result.filter(measureMatches).length
  const passed = correct === result.length
  const every = result.length === 2 ? 'Both' : 'All ' + numberWords[result.length]
  const verdict = passed ? `Correct. ${every} measures match.` : `Try again. ${correct} of ${result.length} measures correct.`
  const expected = measures(target, spec)
  const actual = measures(answer, spec)
  const lines = result.map((r, m) => {
    const message = measureFeedback(expected[m], actual[m], r)
    return `<p><strong>Measure ${m + 1}.</strong> ${message}</p>`
  }).join('')
  const missed = result.flatMap((r, m) => measureMatches(r) ? [] : [clip('bar-' + m, 'Replay measure ' + (m + 1))])
  return `<div class="feedback ${passed ? 'correct' : 'retry'}" tabindex="-1" id="feedback">
    <h3>${verdict}</h3>${passed ? '' : '<p>Feedback updates as you edit.</p>'}${lines}<div class="row">${missed.join('')}</div></div>`
}
function entryInstructions(rhythmOnly, room, measure, hasNeighbor, spec) {
  if (selected) {
    const edit = rhythmOnly ? 'Choose a duration to change this note.'
      : 'Choose a duration, drag the note to a new pitch, or use the pitch buttons.'
    const split = selected.beats > 1 ? ' Choose a beat number above the staff to split this note.' : ''
    const merge = hasNeighbor ? ' Choose Merge beneath a neighbor to join the two notes.' : ''
    return `${edit} This note can use up to ${room} ${room === 1 ? 'beat' : 'beats'} in its measure.${split}${merge}`
  }
  if (insertBefore) {
    const choice = rhythmOnly ? 'a duration' : 'a pitch on the staff or below'
    return `Choose ${choice} to insert a note at the highlighted gap in measure ${measure + 1}.`
  }
  const silence = unit.rests ? ' Choose Rest, then a duration, to enter a silence.' : ''
  if (rhythmOnly) return `Listen after the ${numberWords[spec.beats]}-beat count-in. Read the meter from the time signature.` + ' Each note is middle C. Enter one duration for each note you hear, then select any note to edit it.' + silence
  return `The melody plays after a ${numberWords[spec.beats]}-beat count-in, so you can measure each note against the beat. ` + 'Choose a duration and click the staff to enter a pitch. Use + between notes to insert where a beat is free. Drag a note to change its pitch, or select a note to split or merge it.' + (unit.rests ? ' Choose Rest to enter a silence of the chosen duration.' : '')
}

function followupPrompt(draft) {
  if (!draft.followup) return ''
  const bars = draft.followup.missedBars.map(index => index + 1)
  const label = bars.length === 1 ? `measure ${bars[0]}` : 'measures ' + bars.slice(0, -1).join(', ') + ' and ' + bars.at(-1)
  return `<div class="hint"><p>Your first check showed a rhythm difference in ${label}. Listen to the same phrase on middle C.</p>
    ${button('followup', 'Practice this rhythm', 'class="btn"')}</div>`
}

async function refreshInputs() {
  inputs = await listInputs()
  if (view === 'unit' && isPerformance() && !take) render()
}
function inputControls(keyboard) {
  const busy = take ? 'disabled' : ''
  const source = keyboard ? inputChoice.source : 'audio'
  const picker = (field, label, options, chosen) => `<label><span class="field-label">${label}</span>
    <select data-input="${field}" ${busy}>${options.map(([value, name, off]) =>
      `<option value="${escapeHtml(value)}" ${value === chosen ? 'selected' : ''} ${off ? 'disabled' : ''}>${escapeHtml(name)}</option>`).join('')}</select></label>`
  const devices = (list, fallback) => [['', fallback], ...list.map(device => [device.id, device.label])]
  return (keyboard ? picker('source', 'Record from', [['audio', 'Microphone'],
    ['midi', midiSupported() ? 'MIDI keyboard' : 'MIDI keyboard (not supported in this browser)', !midiSupported()]], source) : '') +
    (source === 'midi' ? picker('midi', 'MIDI device', devices(inputs.midi, 'Any connected keyboard'), inputChoice.midi)
      : picker('audio', 'Audio input', devices(inputs.audio, 'Default microphone'), inputChoice.audio))
}
function takeReport({ check, error }) {
  if (error) return `<div class="feedback retry" tabindex="-1" id="feedback"><h3>Recording could not start.</h3><p>${error}</p></div>`
  if (!check) return ''
  if (!check.take.length) return `<div class="feedback retry" tabindex="-1" id="feedback"><h3>Nothing was heard.</h3>
    <p>Check the input chosen above and try again. This take was not counted.</p></div>`
  const correct = check.result.filter(measureMatches).length
  const passed = correct === check.result.length
  const every = check.result.length === 2 ? 'Both' : 'All ' + numberWords[check.result.length]
  const octaves = Math.abs(check.shift) / 12
  const moved = octaves ? `, written ${octaves === 1 ? 'an octave' : 'two octaves'} ${check.shift < 0 ? 'higher' : 'lower'} than you sang` : ''
  const lines = check.result.map((bar, m) => `<strong>Measure ${m + 1}.</strong> ${takeFeedback(bar)}`).join(' ')
  return `<div class="feedback ${passed ? 'correct' : 'retry'}" tabindex="-1" id="feedback">
    <h3>${passed ? `Correct. ${every} measures match.` : `${correct} of ${check.result.length} measures correct.`}</h3>
    <p>This is what was heard, at about ♩ = ${check.tempo}${moved}.${passed ? '' : ' Notes that differ from the page are in red.'}</p>
    <div class="score heard-score"><div class="stave heard-stave"></div></div>
    ${passed ? '' : `<p>${lines}</p>`}
    <p class="heard">${passed ? '' : `Record again to practice. `}Your first take of each phrase is the one that counts toward progress. No audio was kept.</p></div>`
}
// The heard staff read aloud, for students who do not see it.
function heardLabel(bars) {
  return 'What was heard. ' + bars.map((bar, m) => `Measure ${m + 1}: ` + bar.map(({ midis, beats, flagged, off }) =>
    `${midis.length ? (midis.length > 1 ? 'chord ' : '') + midis.map(midiName).join(' ') : 'rest'} for ${beats === 0.5 ? 'half a beat' : beats === 1 ? '1 beat' : beats + ' beats'}${flagged || off.length ? ', differs' : ''}`).join(', ')).join('. ')
}

function renderPerformance(focus) {
  const draft = currentDraft()
  const { target, spec } = draft
  const keyboard = stage === 'keyboard'
  const leftHand = spec.clef === 'bass'
  const span = spec.bars === 2 ? 'both measures' : `all ${numberWords[spec.bars]} measures`
  const hand = leftHand
    ? 'Find the C below middle C. Place your left little finger on C and your other fingers on D through G, with your thumb on G.'
    : 'Find middle C on your keyboard. Place your right thumb on C and your other fingers on D through G.'
  const instruction = keyboard
    ? `${hand} Start on ${noteName(target[0]).replace('chord', 'the chord')} and play ${span}. To have your playing checked, choose Record and begin after the ${numberWords[spec.beats]}-beat count-in.`
    : `Play the starting pitch, then sing ${span} on a syllable of your choice, in any octave that suits your voice. To have your singing checked, choose Record and begin after the ${numberWords[spec.beats]}-beat count-in.`
  const hint = keyboard ? '' : skipHint(target, spec)
  const doing = keyboard ? 'playing' : 'singing'
  const phase = take?.phase
  // A microphone hears one pitch at a time, so chords are checked from a MIDI keyboard only.
  const needsMidi = keyboard && target.some(isChord) && inputChoice.source !== 'midi'
  const record = phase === 'opening' ? button('record', 'Opening the input…', 'class="btn primary" disabled')
    : phase === 'count' ? button('record', '■ Cancel', 'class="btn playing"')
      : phase === 'recording' ? button('record', '■ Stop and check', 'class="btn playing"')
        : button('record', `● ${draft.takes ? 'Record again' : 'Record my ' + doing}`, `class="btn primary" ${needsMidi ? 'disabled' : ''}`)
  const status = phase === 'count' ? `Listen to the count-in, then ${keyboard ? 'play' : 'sing'}.`
    : phase === 'recording' ? `<span class="live">● Recording.</span> It stops by itself at the end of the phrase.`
      : needsMidi ? 'Chords are checked from a MIDI keyboard. Choose it under Record from.' : ''
  exercise.innerHTML = `
    <h2 id="exercise-title" tabindex="-1">${keyboard ? 'Play the phrase on your keyboard' : 'Sing from the staff'}</h2>
    <p class="instruction">${instruction}</p>
    <div class="score"><div class="stave"></div></div>
    ${keyboard ? '' : `<div class="row">${clip('start', 'Starting pitch')}</div>`}
    ${hint ? `<p class="hint"><strong>Listen for the skip.</strong> ${hint}</p>` : ''}
    <div class="take">
      <div class="entry">${inputControls(keyboard)}</div>
      <label class="take-option"><input type="checkbox" data-input="metronome" ${inputChoice.metronome ? 'checked' : ''} ${take ? 'disabled' : ''}>
        Keep the metronome going while I record</label>
      <div class="row" style="margin-top:16px">${record}<span class="take-status">${status}</span></div>
      <p class="take-note">Recording is optional. Your ${doing} is checked in this browser and is not saved or sent anywhere.</p>
    </div>
    ${takeReport(draft)}
    <div class="footer row">
      <span class="answer">${clip('model', 'Play answer')}</span>
      ${button('next-phrase', keyboard ? 'Play another phrase →' : 'Sing another phrase →', 'class="btn"')}
    </div>`
  displayStaff(exercise.querySelector('.stave'), target, undefined, spec)
  const heard = exercise.querySelector('.heard-stave')
  if (heard) displayHeard(heard, draft.check.heard, spec, heardLabel(draft.check.heard))
  if (focus) exercise.querySelector(`[data-action="${focus}"]:not(:disabled)`)?.focus({ preventScroll: true })
}

// Record: open the input, click one measure, listen for the phrase, then grade what was heard.
async function toggleRecording() {
  if (take) {
    if (take.phase === 'recording') finishTake(take)
    else {
      closeAudio()
      render('record')
    }
    return
  }
  closeAudio()
  const draft = currentDraft()
  const source = stage === 'keyboard' ? inputChoice.source : 'audio'
  const mine = take = { phase: 'opening', draft, source, singing: stage === 'sing' }
  draft.error = ''
  render('record')
  try {
    await prepareAudio()
    const input = await openInput({ source, deviceId: inputChoice[source], ceiling: analysisCeiling }, audioContext())
    if (take !== mine) {
      input.cancel()
      return
    }
    mine.input = input
    mine.phase = 'count'
    // Device names become available once access has been allowed.
    inputs = await listInputs()
    if (take !== mine) return
    render('record')
    // Leave room for a slower tempo than the count-in.
    const beats = Math.ceil(draft.spec.beats * draft.spec.bars * 1.3 + 2)
    await countIn(draft.spec.beats, () => {
      if (take !== mine) return
      input.start()
      mine.phase = 'recording'
      audioStatus.textContent = 'Recording.'
      render('record')
      mine.timer = setTimeout(() => finishTake(mine), beats * 60 / tempo * 1000)
    }, inputChoice.metronome ? beats : 0)
  } catch (error) {
    if (take !== mine) return
    cancelTake()
    draft.error = error.message
    render('record')
    exercise.querySelector('#feedback').focus()
  }
}
function finishTake(mine) {
  if (take !== mine) return
  clearTimeout(mine.timer)
  const heard = mine.input.stop()
  stopAudio()
  take = null
  audioStatus.textContent = ''
  const { draft } = mine
  // A microphone cannot tell when a piano note was released, so only voices and MIDI are checked for rests.
  const graded = gradeTake(draft.target, heard, { spec: draft.spec, tempo, anyOctave: mine.singing, checkReleases: mine.singing || mine.source === 'midi' })
  draft.check = { ...graded, take: heard }
  if (heard.length) {
    const learner = currentLearner()
    if (!draft.takes && learner) {
      draft.savedAttempt = firstResult(learner, draft.target, graded.result, mine.singing ? unit.skills.singing : unit.skills.keyboard)
      saveResult(draft.savedAttempt)
    } else if (draft.savedAttempt && !draft.savedAttempt.finished && graded.result.every(measureMatches)) {
      draft.savedAttempt = { ...draft.savedAttempt, finished: true }
      saveResult(draft.savedAttempt)
    }
    draft.takes++
  }
  render()
  exercise.querySelector('#feedback').focus()
}
async function chooseInput(field, value) {
  const draft = currentDraft()
  draft.error = ''
  if (field === 'source') {
    if (value === 'midi') {
      try { await connectMidi(() => void refreshInputs()) } catch (error) {
        draft.error = error.message
        value = 'audio'
      }
    }
    inputChoice.source = value === 'midi' ? 'midi' : 'audio'
  } else if (field === 'metronome') inputChoice.metronome = value
  else if (field === 'audio' || field === 'midi') inputChoice[field] = value
  try { localStorage.setItem(inputKey, JSON.stringify(inputChoice)) } catch { /* The choice lasts for this visit. */ }
  await refreshInputs()
  exercise.querySelector(`[data-input="${field}"]`)?.focus()
}

function render(focus) {
  const active = focus ?? document.activeElement?.dataset.action
  renderStages()
  if (isReading()) {
    // The page is drawn once. After that only its play buttons change.
    if (exercise.firstElementChild?.dataset.lesson !== `${stage}-${unit.id}`) renderLesson(exercise, unit, { clip, button }, stage)
    else for (const control of exercise.querySelectorAll('[data-play-label]')) {
      const on = control.dataset.action === playing
      control.textContent = on ? '■ Stop' : '▷ ' + control.dataset.playLabel
      control.classList.toggle('playing', on)
    }
    return
  }
  if (stage === 'staff') {
    renderStaffReading(exercise, drafts.staff, round => {
      const learner = currentLearner()
      if (learner) saveResult(staffRecord(round, learner))
    }, () => {
      drafts.staff = staffRound(drafts.staff)
      showStage('staff')
    })
    return
  }
  if (isPerformance()) {
    renderPerformance(active)
    return
  }
  const rhythmOnly = isRhythmStage()
  const draft = currentDraft()
  const { answer, entryOrder, target, spec, hasCheckedAnswer } = draft
  const total = beatCount(answer)
  const needed = spec.beats * spec.bars
  const { measure, room } = entrySpace(answer, selected, insertBefore, spec)
  if (!selected && room && draft.duration > room) draft.duration = 1
  const shownDuration = selected?.beats ?? draft.duration
  const result = hasCheckedAnswer ? grade(target, answer, { assessPitch: !rhythmOnly, spec }) : null
  if (result && draft.savedAttempt && !draft.savedAttempt.finished && result.every(measureMatches)) {
    draft.savedAttempt = { ...draft.savedAttempt, finished: true }
    saveResult(draft.savedAttempt)
  }
  const lastEntry = latestEntry(answer, entryOrder)
  const canUndo = lastEntry && hasRoomToUnmerge(answer, lastEntry, spec)
  const hasNeighbor = selected && measures(answer, spec)[measure].length > 1
  const pitchRange = Array.from({ length: spec.high - spec.low + 1 }, (_, i) => spec.low + i)
  const pitchLabel = pitchRange.length > 7 ? pitchName : pitchLetter
  // Rhythm entry adds a note or a rest as soon as a duration is chosen, so it needs a mode.
  const restShown = selected ? isRest(selected) : rhythmOnly && draft.rest
  const kindButton = (rest, label) => button(rest ? 'kind-rest' : 'kind-note', label, `class="note" aria-pressed="${restShown === rest}"`)
  const canRejoin = lastEntry?.splitFrom && answer.includes(lastEntry.splitFrom)
  const complete = result?.every(measureMatches)
  const titles = { dictate: 'Write what you hear', rhythm: 'Write the rhythm', followup: 'Practice the rhythm from your melody' }
  const nextLabels = { dictate: 'Practice another melody', rhythm: 'Practice another rhythm', followup: 'Try a fresh melody' }
  exercise.innerHTML = `
    <h2 id="exercise-title" tabindex="-1">${titles[stage]}</h2>
    <p class="instruction">${entryInstructions(rhythmOnly, room, measure, hasNeighbor, spec)}</p>
    <div class="row" style="margin-top:16px">${rhythmOnly ? '' : clip('tonic', 'Tonic (C)')}${clip('target', rhythmOnly ? 'Play rhythm' : 'Play dictation')}</div>
    <div class="score"><div class="stave"></div></div>
    ${insertBefore ? button('cancel-insert', 'Cancel insertion', 'class="btn"') : ''}
    ${selected ? `<div class="edit-note"><strong>Editing ${noteName(selected)} in measure ${measure + 1}</strong>
      ${button('done', 'Done editing', 'class="btn"')} ${button('remove', 'Remove note', 'class="btn"')}</div>` : ''}
    <div class="entry">${rhythmOnly && unit.rests ? `<div><span class="field-label" id="kind-label">${selected ? 'Change to' : 'Enter'}</span>
      <div class="row" role="group" aria-labelledby="kind-label">${kindButton(false, 'Note')}${kindButton(true, 'Rest')}</div></div>` : ''}
    <div><span class="field-label" id="length-label">${rhythmOnly && !selected ? (draft.rest ? 'Add a rest' : 'Add a note') : 'Duration'}</span><div class="row" role="group" aria-labelledby="length-label">
      ${unit.durations.filter(beats => beats <= spec.beats).map(beats => button('length-' + beats, durationIcon(beats, restShown), `class="choice" aria-label="${durationNames[beats]} ${restShown ? 'rest' : 'note'}" title="${durationNames[beats]} ${restShown ? 'rest' : 'note'}" ${!rhythmOnly || selected ? `aria-pressed="${shownDuration === beats}"` : ''} ${beats > room ? 'disabled' : ''}`)).join('')}</div></div>
    ${rhythmOnly ? '' : `<div><span class="field-label" id="pitch-label">${selected ? 'Change pitch' : 'Add pitch'}</span><div class="row" role="group" aria-labelledby="pitch-label">
      ${pitchRange.map(pitch => button('pitch-' + pitch, pitchLabel(pitch), `class="note" aria-label="${selected ? 'Set pitch to' : 'Add'} ${pitchName(pitch)}" ${selected ? `aria-pressed="${selected.pitch === pitch}"` : ''} ${!room ? 'disabled' : ''}`)).join('')}
      ${unit.rests ? button('pitch-rest', 'Rest', `class="note" aria-label="${selected ? 'Change to a rest' : 'Add a rest'}" ${selected ? `aria-pressed="${isRest(selected)}"` : ''} ${!room ? 'disabled' : ''}`) : ''}</div></div>`}</div>
    <div class="row" style="margin-top:16px">${button('undo', lastEntry?.mergedFrom ? 'Undo merge' : canRejoin ? 'Undo split' : 'Undo last note', `class="btn" ${canUndo ? '' : 'disabled'}`)}
      ${answer.length ? clip('mine', 'Hear my answer') : ''}<span class="progress">${total} of ${needed} beats entered</span></div>
    ${lastEntry && !canUndo ? '<p>Free a beat in this measure to restore the original notes.</p>' : ''}
    ${feedback(result, target, answer, spec)}
    ${stage === 'dictate' ? followupPrompt(draft) : ''}
    ${stage === 'followup' ? button('dictate', 'Back to original melody', 'class="btn"') : ''}
    ${complete ? `<div class="footer">${button('next', nextLabels[stage] + ' →', 'class="btn primary"')}</div>`
      : !hasCheckedAnswer ? `<div class="footer">${button('check', 'Check my answer', `class="btn primary" ${total === needed ? '' : 'disabled'}`)}</div>` : ''}`
  const staffEntry = {
    measure, selected, insertBefore, beats: shownDuration, grading: result,
    onPitch: rhythmOnly ? null : pitch => act('pitch-' + pitch, ''),
    onDragStart: prepareDragAudio,
    onAudition: pitch => { void auditionPitch(pitch).catch(audioError) },
    onDragCancel: stopAudition,
    onDrop: (note, pitch) => {
      insertBefore = null
      selected = note
      note.pitch = pitch
      render('select-' + answer.indexOf(note))
    }
  }
  displayStaff(exercise.querySelector('.stave'), answer, staffEntry, spec)
  if (active) {
    const el = document.querySelector(`[data-action="${active}"]:not(:disabled)`)
    if (el) el.focus({ preventScroll: true })
    else if (rhythmOnly && room && active.startsWith('length-')) exercise.querySelector('[data-action=length-1]').focus({ preventScroll: true })
    else if (active.startsWith('pitch-') || active.startsWith('length-')) exercise.querySelector('[data-action=next], [data-action=check], #feedback')?.focus({ preventScroll: true })
  }
}
function getClip(action) {
  if (isReading()) return lessonClip(unit, action)?.notes
  if (action === 'start') return [currentDraft().target[0]]
  if (action === 'model') return currentDraft().target
  if (action === 'tonic') return [{ pitch: 0, beats: 1 }]
  const { target, answer, spec } = currentDraft()
  if (action === 'target') return target
  if (action === 'mine') return answerPlayback(answer, spec)
  if (action.startsWith('bar-')) return measures(target, spec)[Number(action.slice(4))]
}
async function act(action, focus = action) {
  if (action === 'record') {
    if (isPerformance() && view === 'unit') await toggleRecording()
    return
  }
  if (action.startsWith('key-')) {
    void auditionPitch(Number(action.slice(4))).catch(audioError)
    return
  }
  const sameClip = playing === action
  closeAudio()
  const notes = getClip(action)
  if (notes) {
    if (sameClip) { render(action); return }
    playing = action
    const token = playbackId
    render(action)
    try {
      // Dictation playback starts with one measure of clicks so durations can be counted.
      const clicks = isReading() ? lessonClip(unit, action).clicks
        : !isPerformance() && (action === 'target' || action.startsWith('bar-')) ? currentDraft().spec.beats : 0
      await play(notes, () => { if (token === playbackId) { playing = ''; render() } }, clicks)
    } catch {
      if (token === playbackId) {
        closeAudio()
        render(action)
        audioError()
      }
    }
    return
  }
  if (action === 'progress' || action === 'home') {
    if (view === action) return
    openPage(action)
    record(true)
    document.querySelector('#unit-title').focus()
    return
  }
  if (action.startsWith('unit-')) {
    const next = units.find(candidate => candidate.id === action.slice(5))
    if (!next || (next === unit && view === 'unit')) return
    openUnit(next)
    record(true)
    document.querySelector('#unit-title').focus()
    return
  }
  // A search result inside a lesson or reference page opens the page at that section.
  if (action.startsWith('find-')) {
    const [, id, page, section] = action.split('-')
    const next = units.find(candidate => candidate.id === id)
    if (!next || !['lesson', 'reference'].includes(page)) return
    openUnit(next)
    showStage(page)
    const heading = exercise.querySelector('#section-' + section)
    heading?.scrollIntoView()
    heading?.focus({ preventScroll: true })
    return
  }
  if (action.startsWith('practice-')) {
    const [, id, nextStage] = action.split('-')
    const next = units.find(candidate => candidate.id === id)
    if (!next || !tabs.includes(nextStage)) return
    openUnit(next)
    showStage(nextStage)
    return
  }
  if (tabs.includes(action)) {
    showStage(action)
    return
  }
  if (action === 'followup' && stage === 'dictate' && drafts.dictate.followup) {
    showStage('followup')
    return
  }
  const draft = currentDraft()
  if (!draft) return
  if (isPerformance()) {
    if (action === 'next-phrase') {
      if (stage === 'keyboard') drafts.keyboard = keyboardDraft(draft, drafts.dictate)
      else drafts.sing = singingDraft(draft, drafts.dictate)
      showStage(stage)
    }
    return
  }
  const { answer, entryOrder, target, spec } = draft
  const rhythmOnly = isRhythmStage()
  if (action === 'next' && stage === 'followup') {
    const next = unit.newMelody({ previous: drafts.dictate, missedBars: draft.missedBars, reserved: drafts.sing })
    drafts.dictate = practiceDraft(next)
    showStage('dictate')
    return
  }
  if (action === 'next') {
    drafts[stage] = practiceDraft(rhythmOnly ? unit.newRhythm({ previous: draft })
      : unit.newMelody({ previous: draft, reserved: drafts.sing }))
    insertBefore = null
    selected = null
    render('target')
    return
  }
  const { measure, room } = entrySpace(answer, selected, insertBefore, spec)
  if (action.startsWith('insert-')) {
    insertBefore = answer[Number(action.slice(7))]
    selected = null
    focus = 'length-1'
  }
  if (action === 'cancel-insert') {
    focus = 'insert-' + answer.indexOf(insertBefore)
    insertBefore = null
  }
  if (action.startsWith('select-')) {
    selected = answer[Number(action.slice(7))]
    insertBefore = null
  }
  if (action === 'done') {
    focus = 'select-' + answer.indexOf(selected)
    selected = null
  }
  if (action.startsWith('merge-') && selected) {
    const entry = mergeAdjacentNotes(answer, selected, answer[Number(action.slice(6))], spec)
    if (!entry) return
    entryOrder.push(entry)
    selected = entry.note
    focus = 'select-' + answer.indexOf(selected)
  }
  if (action.startsWith('split-') && selected) {
    const tail = splitHeldNote(answer, selected, Number(action.slice(6)))
    if (!tail) return
    entryOrder.push({ note: tail, splitFrom: selected })
    selected = tail
    focus = 'select-' + answer.indexOf(tail)
  }
  function addNote(pitch, beats) {
    const note = { pitch, beats, measure }
    const index = insertBefore ? answer.indexOf(insertBefore) : answer.length
    answer.splice(index, 0, note)
    entryOrder.push({ note })
    insertBefore = null
  }
  if (action.startsWith('length-')) {
    const beats = Number(action.slice(7))
    if (beats > room) return
    if (selected) selected.beats = beats
    else if (rhythmOnly) addNote(draft.rest ? null : 0, beats)
    else draft.duration = beats
  }
  if (rhythmOnly && action.startsWith('kind-') && unit.rests) {
    const rest = action === 'kind-rest'
    if (selected) selected.pitch = rest ? null : 0
    else draft.rest = rest
  }
  if (!rhythmOnly && action.startsWith('pitch-')) {
    if (action === 'pitch-rest' && !unit.rests) return
    const pitch = action === 'pitch-rest' ? null : Number(action.slice(6))
    if (selected) selected.pitch = pitch
    else if (draft.duration <= room) addNote(pitch, draft.duration)
  }
  if (action === 'remove' && selected) {
    removeNote(answer, entryOrder, selected)
    selected = null
    focus = 'length-1'
  }
  if (action === 'undo') {
    const entry = latestEntry(answer, entryOrder)
    if (!entry || !hasRoomToUnmerge(answer, entry, spec)) return
    const { note, splitFrom, mergedFrom } = entry
    const index = answer.indexOf(note)
    if (splitFrom && answer.includes(splitFrom)) splitFrom.beats += note.beats
    removeNote(answer, entryOrder, note)
    if (mergedFrom) answer.splice(index, 0, ...mergedFrom)
    selected = null
    insertBefore = null
  }
  if (action === 'check' && !draft.hasCheckedAnswer) {
    selected = null
    draft.hasCheckedAnswer = true
    const firstCheck = grade(target, answer, { assessPitch: !rhythmOnly, spec })
    if (stage === 'dictate') {
      const practice = rhythmFollowup(target, firstCheck)
      if (practice) draft.followup = { ...practiceDraft({ target: practice.target, spec }), missedBars: practice.missedBars }
    }
    const learner = currentLearner()
    if (learner) {
      draft.savedAttempt = firstResult(learner, target, firstCheck, rhythmOnly ? unit.skills.rhythm : unit.skills.melody)
      saveResult(draft.savedAttempt)
    }
  }
  render(focus)
  if (action === 'check') exercise.querySelector('#feedback').focus()
}
// Search runs in the browser over the course's own text. Results open under the box.
const searchBox = document.querySelector('#search-box')
const searchResults = document.querySelector('#search-results')
const searchIndex = buildIndex(units)
function showResults() {
  const query = searchBox.value.trim()
  const hits = search(searchIndex, query)
  searchResults.hidden = query.length < 2
  searchResults.innerHTML = `<p class="${hits.length ? 'sr-only' : 'no-hits'}" role="status">${hits.length ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'}` : 'Nothing found. Try a single term, such as “rest” or “bass clef”.'}</p>
    <ul>${hits.map(hit => `<li><button type="button" class="hit" data-action="${hit.action}"><small>${hit.where}</small><strong>${hit.title}</strong><span>${hit.snippet}</span></button></li>`).join('')}</ul>`
}
searchBox.addEventListener('input', showResults)
searchBox.addEventListener('focus', showResults)
document.querySelector('.search').addEventListener('keydown', event => {
  const hits = [...searchResults.querySelectorAll('.hit')]
  const at = hits.indexOf(document.activeElement)
  if (event.key === 'Escape') {
    searchResults.hidden = true
    searchBox.focus()
  } else if (event.key === 'ArrowDown' && hits.length) {
    event.preventDefault()
    hits[Math.min(at + 1, hits.length - 1)].focus()
  } else if (event.key === 'ArrowUp' && at >= 0) {
    event.preventDefault()
    ;(hits[at - 1] ?? searchBox).focus()
  } else if (event.key === 'Enter' && event.target === searchBox && hits.length) {
    hits[0].click()
  }
})
document.addEventListener('click', event => {
  // A link to a section of the page scrolls there without changing the tab's address.
  const jump = event.target.closest('[data-jump]')
  if (jump) {
    event.preventDefault()
    const heading = exercise.querySelector('#section-' + jump.dataset.jump)
    heading.scrollIntoView()
    heading.focus({ preventScroll: true })
    return
  }
  const control = event.target.closest('[data-action]')
  // Choosing a result or clicking elsewhere closes the results. The query stays in the box.
  if (!event.target.closest('.search') || control) searchResults.hidden = true
  if (control && !control.disabled) void act(control.dataset.action)
})
exercise.addEventListener('keydown', event => {
  if (event.key === 'Escape' && (selected || insertBefore)) {
    event.preventDefault()
    void act(insertBefore ? 'cancel-insert' : 'done')
  } else if (event.target.matches('.note-target, .insert-target, .merge-target, .key') && ['Enter', ' '].includes(event.key)) {
    event.preventDefault()
    void act(event.target.closest('[data-action]').dataset.action)
  }
})
exercise.addEventListener('change', event => {
  const field = event.target.dataset.input
  if (field && !take) void chooseInput(field, event.target.type === 'checkbox' ? event.target.checked : event.target.value)
})
navigator.mediaDevices?.addEventListener?.('devicechange', () => void refreshInputs())
window.addEventListener('pagehide', closeAudio)
window.addEventListener('popstate', () => showPlace(placeAt(location.hash)))
await document.fonts.load('40px Bravura')
showView()
record()
void refreshInputs()
onProgress(next => {
  progress = next
  if (view === 'progress') renderProgress()
})
// A change of account starts the exercises afresh on the tab that is open.
await startAccount(() => startUnit(tabs.includes(stage) ? stage : 'dictate'))
