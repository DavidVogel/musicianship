import { newStaffRound, renderStaffReading, staffRecord } from './staff-reading.js'
import { selfAssessments, unitOne } from './skills.js'
import { currentLearner, saveResult, startAccount } from './account.js'
import { firstResult, performanceResult } from './progress.js'
import { answerPlayback, beatCount, entrySpace, drawPhrase, drawRhythm, durations, grade, measureMatches, measureFeedback, measures, mergeAdjacentNotes, pitches, skipHint, rhythmFollowup, splitHeldNote } from './music.js'
import { displayStaff, durationIcon } from './staff.js'
import { auditionPitch, play, prepareAudio, stopAudio, stopAudition } from './audio.js'

const stages = document.querySelector('#stages')
const exercise = document.querySelector('#exercise')
const audioStatus = document.querySelector('#audio-status')
const usedMelodies = new Set()
const usedRhythms = new Set()

function practiceDraft(target) {
  // Keep entry order separately so undo works for notes inserted mid-measure.
  return { target, answer: [], entryOrder: [], duration: 1, savedAttempt: null, hasCheckedAnswer: false }
}

function performanceDrafts(target) {
  return { sing: { target, assessment: null }, keyboard: { target, assessment: null } }
}

function freshDrafts() {
  const target = drawPhrase(usedMelodies)
  return {
    staff: newStaffRound(),
    ...performanceDrafts(target),
    dictate: practiceDraft(drawPhrase(usedMelodies, target)),
    rhythm: practiceDraft(drawRhythm(usedRhythms))
  }
}

let drafts = freshDrafts()
let stage = 'sing'
let selected = null
let insertBefore = null
let playing = ''
let playbackId = 0

// The focused exercise belongs to its source melody. The rhythm tab keeps its own draft.
function isRhythmStage() {
  return stage === 'rhythm' || stage === 'followup'
}
function currentDraft() {
  return stage === 'followup' ? drafts.dictate.followup : drafts[stage]
}
function showStage(nextStage) {
  selected = null
  insertBefore = null
  stage = nextStage
  render()
  document.querySelector('#exercise-title').focus()
}

function button(action, label, options = '') {
  return `<button type="button" data-action="${action}" ${options}>${label}</button>`
}
function clip(action, label) {
  return button(action, playing === action ? '■ Stop' : '▷ ' + label,
    `data-play-label="${label}" class="btn ${playing === action ? 'playing' : ''}"`)
}
function closeAudio() {
  ++playbackId
  stopAudio()
  playing = ''
  audioStatus.textContent = ''
}
function renderStages() {
  const tab = stage === 'followup' ? 'dictate' : stage
  stages.innerHTML = [['staff', unitOne.staff.title], ['sing', unitOne.singing.title], ['keyboard', unitOne.keyboard.title], ['dictate', unitOne.melody.title], ['rhythm', unitOne.rhythm.title]].map(([id, title]) =>
    button(id, title, `class="stage" ${id === tab ? 'aria-current="step"' : ''}`)
  ).join('')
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

function hasRoomToUnmerge(answer, entry) {
  return !entry?.mergedFrom || beatCount(entry.mergedFrom) <= entrySpace(answer, entry.note).room
}

function removeNote(answer, entryOrder, note) {
  answer.splice(answer.indexOf(note), 1)
  entryOrder.splice(entryOrder.findIndex(entry => entry.note === note), 1)
}

function feedback(result, target, answer) {
  if (!result) return ''
  const correct = result.filter(measureMatches).length
  const passed = correct === result.length
  const verdict = passed ? 'Correct. Both measures match.' : `Try again. ${correct} of ${result.length} measures correct.`
  const expected = measures(target)
  const actual = measures(answer)
  const lines = result.map((r, m) => {
    const message = measureFeedback(expected[m], actual[m], r)
    return `<p><strong>Measure ${m + 1}.</strong> ${message}</p>`
  }).join('')
  const missed = result.flatMap((r, m) => measureMatches(r) ? [] : [clip('bar-' + m, 'Replay measure ' + (m + 1))])
  return `<div class="feedback ${passed ? 'correct' : 'retry'}" tabindex="-1" id="feedback">
    <h3>${verdict}</h3>${passed ? '' : '<p>Feedback updates as you edit.</p>'}${lines}<div class="row">${missed.join('')}</div></div>`
}
function entryInstructions(rhythmOnly, room, measure, hasNeighbor) {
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
  if (rhythmOnly) return 'Listen after the three-beat count-in. Each note is middle C. Enter one duration for each note you hear, then select any note to edit it.'
  return 'Choose a duration and click the staff to enter a pitch. Use + between notes to insert where a beat is free. Drag a note to change its pitch, or select a note to split or merge it.'
}

function followupPrompt(draft) {
  if (!draft.followup) return ''
  const bars = draft.followup.missedBars.map(index => index + 1)
  const label = bars.length === 1 ? `measure ${bars[0]}` : 'both measures'
  return `<div class="hint"><p>Your first check showed a rhythm difference in ${label}. Listen to the same phrase on middle C.</p>
    ${button('followup', 'Practice this rhythm', 'class="btn"')}</div>`
}

function renderPerformance(focus) {
  const { target, assessment } = currentDraft()
  const keyboard = stage === 'keyboard'
  const instruction = keyboard
    ? `Find middle C on your keyboard. Place your right thumb on C and your other fingers on D through G. Start on ${pitches[target[0].pitch]}4 and play both measures. Listen to the reference to compare pitches and note lengths.`
    : 'Play the starting pitch, then sing both measures on a syllable of your choice. Play the reference melody to compare.'
  exercise.innerHTML = `
    <h2 id="exercise-title" tabindex="-1">${keyboard ? 'Play the phrase on your keyboard' : 'Sing from the staff'}</h2>
    <p class="instruction">${instruction}</p>
    <div class="score"><div class="stave"></div></div>
    <div class="row">${clip('start', 'Starting pitch')}${clip('model', 'Reference melody')}</div>
    ${keyboard ? '' : `<p class="hint"><strong>Listen for the skip.</strong> ${skipHint(target)}</p>`}
    ${assessment ? `<p id="performance-response" tabindex="-1"><strong>Self-assessed</strong> · ${selfAssessments[assessment]}</p>`
      : `<p id="performance-question">How closely did your ${keyboard ? 'playing' : 'singing'} match the reference?</p>
        <div class="row" role="group" aria-labelledby="performance-question">
          ${Object.entries(selfAssessments).map(([value, label]) => button('assess-' + value, label, 'class="btn"')).join('')}
        </div>`}
    <div class="footer row">
      ${keyboard ? button('sing', 'Return to sight singing', 'class="btn"') : button('keyboard', 'Play this phrase on your keyboard →', 'class="btn primary"')}
      ${assessment ? button('next-singing', 'Sing another phrase →', 'class="btn"') : ''}
      ${button('dictate', 'Continue to dictation →', 'class="btn"')}
    </div>`
  displayStaff(exercise.querySelector('.stave'), target)
  if (focus) exercise.querySelector(`[data-action="${focus}"]`)?.focus({ preventScroll: true })
}

function render(focus) {
  const active = focus ?? document.activeElement?.dataset.action
  renderStages()
  if (stage === 'staff') {
    renderStaffReading(exercise, drafts.staff, round => {
      const learner = currentLearner()
      if (learner) saveResult(staffRecord(round, learner))
    }, () => {
      drafts.staff = newStaffRound(drafts.staff)
      showStage('staff')
    })
    return
  }
  if (stage === 'sing' || stage === 'keyboard') {
    renderPerformance(active)
    return
  }
  const rhythmOnly = isRhythmStage()
  const draft = currentDraft()
  const { answer, entryOrder, target, hasCheckedAnswer } = draft
  const total = beatCount(answer)
  const { measure, room } = entrySpace(answer, selected, insertBefore)
  if (!selected && room && draft.duration > room) draft.duration = 1
  const shownDuration = selected?.beats ?? draft.duration
  const result = hasCheckedAnswer ? grade(target, answer, { assessPitch: !rhythmOnly }) : null
  if (result && draft.savedAttempt && !draft.savedAttempt.finished && result.every(measureMatches)) {
    draft.savedAttempt = { ...draft.savedAttempt, finished: true }
    saveResult(draft.savedAttempt)
  }
  const lastEntry = latestEntry(answer, entryOrder)
  const canUndo = lastEntry && hasRoomToUnmerge(answer, lastEntry)
  const hasNeighbor = selected && measures(answer)[measure].length > 1
  const canRejoin = lastEntry?.splitFrom && answer.includes(lastEntry.splitFrom)
  const complete = result?.every(measureMatches)
  const titles = { dictate: 'Write what you hear', rhythm: 'Write the rhythm', followup: 'Practice the rhythm from your melody' }
  const nextLabels = { dictate: 'Practice another melody', rhythm: 'Practice another rhythm', followup: 'Try a fresh melody' }
  exercise.innerHTML = `
    <h2 id="exercise-title" tabindex="-1">${titles[stage]}</h2>
    <p class="instruction">${entryInstructions(rhythmOnly, room, measure, hasNeighbor)}</p>
    <div class="row" style="margin-top:16px">${rhythmOnly ? '' : clip('tonic', 'Tonic (C)')}${clip('target', rhythmOnly ? 'Play rhythm' : 'Play dictation')}</div>
    <div class="score"><div class="stave"></div></div>
    ${insertBefore ? button('cancel-insert', 'Cancel insertion', 'class="btn"') : ''}
    ${selected ? `<div class="edit-note"><strong>Editing ${pitches[selected.pitch]}4 in measure ${measure + 1}</strong>
      ${button('done', 'Done editing', 'class="btn"')} ${button('remove', 'Remove note', 'class="btn"')}</div>` : ''}
    <div class="entry"><div><span class="field-label" id="length-label">${rhythmOnly && !selected ? 'Add a note' : 'Duration'}</span><div class="row" role="group" aria-labelledby="length-label">
      ${durations.map((d, i) => button('length-' + (i + 1), durationIcon(i + 1), `class="choice" aria-label="${d} note" title="${d} note" ${!rhythmOnly || selected ? `aria-pressed="${shownDuration === i + 1}"` : ''} ${i + 1 > room ? 'disabled' : ''}`)).join('')}</div></div>
    ${rhythmOnly ? '' : `<div><span class="field-label" id="pitch-label">${selected ? 'Change pitch' : 'Add pitch'}</span><div class="row" role="group" aria-labelledby="pitch-label">
      ${pitches.map((p, i) => button('pitch-' + i, p, `class="note" aria-label="${selected ? 'Set pitch to' : 'Add'} ${p}4" ${selected ? `aria-pressed="${selected.pitch === i}"` : ''} ${!room ? 'disabled' : ''}`)).join('')}</div></div>`}</div>
    <div class="row" style="margin-top:16px">${button('undo', lastEntry?.mergedFrom ? 'Undo merge' : canRejoin ? 'Undo split' : 'Undo last note', `class="btn" ${canUndo ? '' : 'disabled'}`)}
      ${answer.length ? clip('mine', 'Hear my answer') : ''}<span class="progress">${total} of 6 beats entered</span></div>
    ${lastEntry && !canUndo ? '<p>Free a beat in this measure to restore the original notes.</p>' : ''}
    ${feedback(result, target, answer)}
    ${stage === 'dictate' ? followupPrompt(draft) : ''}
    ${stage === 'followup' ? button('dictate', 'Back to original melody', 'class="btn"') : ''}
    ${complete ? `<div class="footer">${button('next', nextLabels[stage] + ' →', 'class="btn primary"')}</div>`
      : !hasCheckedAnswer ? `<div class="footer">${button('check', 'Check my answer', `class="btn primary" ${total === 6 ? '' : 'disabled'}`)}</div>` : ''}`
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
  displayStaff(exercise.querySelector('.stave'), answer, staffEntry)
  if (active) {
    const el = document.querySelector(`[data-action="${active}"]:not(:disabled)`)
    if (el) el.focus({ preventScroll: true })
    else if (rhythmOnly && room && active.startsWith('length-')) exercise.querySelector('[data-action=length-1]').focus({ preventScroll: true })
    else if (active.startsWith('pitch-') || active.startsWith('length-')) exercise.querySelector('[data-action=next], [data-action=check], #feedback')?.focus({ preventScroll: true })
  }
}
function getClip(action) {
  if (action === 'start') return [currentDraft().target[0]]
  if (action === 'model') return currentDraft().target
  if (action === 'tonic') return [{ pitch: 0, beats: 1 }]
  const { target, answer } = currentDraft()
  if (action === 'target') return target
  if (action === 'mine') return answerPlayback(answer)
  if (action.startsWith('bar-')) return measures(target)[Number(action.slice(4))]
}
async function act(action, focus = action) {
  const sameClip = playing === action
  closeAudio()
  const notes = getClip(action)
  if (notes) {
    if (sameClip) { render(action); return }
    playing = action
    const token = playbackId
    render(action)
    try {
      const countIn = isRhythmStage() && (action === 'target' || action.startsWith('bar-'))
      await play(notes, () => { if (token === playbackId) { playing = ''; render() } }, countIn)
    } catch {
      if (token === playbackId) {
        closeAudio()
        render(action)
        audioError()
      }
    }
    return
  }
  if (action === 'staff' || action === 'sing' || action === 'keyboard' || action === 'dictate' || action === 'rhythm') {
    showStage(action)
    return
  }
  if (action === 'followup' && stage === 'dictate' && drafts.dictate.followup) {
    showStage('followup')
    return
  }
  const draft = currentDraft()
  if (!draft) return
  if (stage === 'sing' || stage === 'keyboard') {
    if (action === 'next-singing' && draft.assessment) {
      Object.assign(drafts, performanceDrafts(drawPhrase(usedMelodies, draft.target, [], drafts.dictate.target)))
      showStage('sing')
    } else if (action.startsWith('assess-') && !draft.assessment) {
      const response = action.slice(7)
      if (!Object.hasOwn(selfAssessments, response)) return
      draft.assessment = response
      const learner = currentLearner()
      if (learner) {
        const skill = stage === 'keyboard' ? unitOne.keyboard : unitOne.singing
        saveResult(performanceResult(learner, draft.target, response, skill))
      }
      render()
      exercise.querySelector('#performance-response').focus()
    }
    return
  }
  const { answer, entryOrder, target } = draft
  const rhythmOnly = isRhythmStage()
  if (action === 'next' && stage === 'followup') {
    const next = drawPhrase(usedMelodies, drafts.dictate.target, draft.missedBars, drafts.sing.target)
    drafts.dictate = practiceDraft(next)
    showStage('dictate')
    return
  }
  if (action === 'next') {
    drafts[stage] = practiceDraft(rhythmOnly ? drawRhythm(usedRhythms, target) : drawPhrase(usedMelodies, target, [], drafts.sing.target))
    insertBefore = null
    selected = null
    render('target')
    return
  }
  const { measure, room } = entrySpace(answer, selected, insertBefore)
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
    const entry = mergeAdjacentNotes(answer, selected, answer[Number(action.slice(6))])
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
    else if (rhythmOnly) addNote(0, beats)
    else draft.duration = beats
  }
  if (!rhythmOnly && action.startsWith('pitch-')) {
    const pitch = Number(action.slice(6))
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
    if (!entry || !hasRoomToUnmerge(answer, entry)) return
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
    const firstCheck = grade(target, answer, { assessPitch: !rhythmOnly })
    if (stage === 'dictate') {
      const practice = rhythmFollowup(target, firstCheck)
      if (practice) draft.followup = { ...practiceDraft(practice.target), missedBars: practice.missedBars }
    }
    const learner = currentLearner()
    if (learner) {
      draft.savedAttempt = firstResult(learner, target, firstCheck, rhythmOnly ? unitOne.rhythm : unitOne.melody)
      saveResult(draft.savedAttempt)
    }
  }
  render(focus)
  if (action === 'check') exercise.querySelector('#feedback').focus()
}
document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]')
  if (control && !control.disabled) void act(control.dataset.action)
})
exercise.addEventListener('keydown', event => {
  if (event.key === 'Escape' && (selected || insertBefore)) {
    event.preventDefault()
    void act(insertBefore ? 'cancel-insert' : 'done')
  } else if (event.target.matches('.note-target, .insert-target, .merge-target') && ['Enter', ' '].includes(event.key)) {
    event.preventDefault()
    void act(event.target.dataset.action)
  }
})
window.addEventListener('pagehide', closeAudio)
await document.fonts.load('40px Bravura')
render()
await startAccount(() => {
  closeAudio()
  drafts = freshDrafts()
  selected = null
  insertBefore = null
  stage = 'sing'
  render()
})
