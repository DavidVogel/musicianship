import { currentLearner, saveResult, startAccount } from './account.js'
import { firstResult } from './progress.js'
import { answerPlayback, beatCount, entrySpace, drawPhrase, durations, grade, measureFeedback, measures, mergeAdjacentNotes, phrases, pitches, splitHeldNote } from './music.js'
import { displayStaff, durationIcon } from './staff.js'
import { auditionPitch, play, prepareAudio, stopAudio, stopAudition } from './audio.js'

const stages = document.querySelector('#stages')
const exercise = document.querySelector('#exercise')
const audioStatus = document.querySelector('#audio-status')
const example = phrases[0]
const used = new Set([example])
let target = drawPhrase(used, example)
let stage = 'sing'
let answer = []
// Undo follows the order of entry even when a note is inserted mid-measure.
const entryOrder = []
let insertBefore = null
let selected = null
let duration = 1
let savedAttempt = null
let hasCheckedAnswer = false
let playing = ''
let playbackId = 0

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
  stages.innerHTML = [['sing', '1. Sight singing'], ['dictate', '2. Dictation']].map(([id, title]) =>
    button(id, title, `class="stage" ${id === stage ? 'aria-current="step"' : ''}`)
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
function latestEntry() {
  return entryOrder.findLast(entry => answer.includes(entry.note))
}

function hasRoomToUnmerge(entry) {
  return !entry?.mergedFrom || beatCount(entry.mergedFrom) <= entrySpace(answer, entry.note).room
}

function removeNote(note) {
  answer.splice(answer.indexOf(note), 1)
  entryOrder.splice(entryOrder.findIndex(entry => entry.note === note), 1)
}

function feedback(result) {
  if (!result) return ''
  const correct = result.filter(r => r.pitch && r.rhythm).length
  const passed = correct === result.length
  const verdict = passed ? 'Correct. Both measures match.' : `Try again. ${correct} of ${result.length} measures correct.`
  const expected = measures(target)
  const actual = measures(answer)
  const lines = result.map((r, m) => {
    const message = measureFeedback(expected[m], actual[m], r)
    return `<p><strong>Measure ${m + 1}.</strong> ${message}</p>`
  }).join('')
  const missed = result.flatMap((r, m) => r.pitch && r.rhythm ? [] : [clip('bar-' + m, 'Replay measure ' + (m + 1))])
  return `<div class="feedback ${passed ? 'correct' : 'retry'}" tabindex="-1" id="feedback">
    <h3>${verdict}</h3>${passed ? '' : '<p>Feedback updates as you edit.</p>'}${lines}<div class="row">${missed.join('')}</div></div>`
}
function render(focus) {
  const active = focus ?? document.activeElement?.dataset.action
  renderStages()
  const sing = stage === 'sing'
  const total = beatCount(answer)
  const { measure, room } = entrySpace(answer, selected, insertBefore)
  if (!selected && room && duration > room) duration = 1
  const shownDuration = selected?.beats ?? duration
  const result = !sing && hasCheckedAnswer ? grade(target, answer) : null
  const learner = currentLearner()
  if (learner && result) {
    if (!savedAttempt) {
      savedAttempt = firstResult(learner, target, result)
      saveResult(savedAttempt)
    } else if (!savedAttempt.finished && result.every(bar => bar.pitch && bar.rhythm)) {
      savedAttempt = { ...savedAttempt, finished: true }
      saveResult(savedAttempt)
    }
  }
  const lastEntry = latestEntry()
  const canUndo = lastEntry && hasRoomToUnmerge(lastEntry)
  const hasNeighbor = selected && measures(answer)[measure].length > 1
  const canRejoin = lastEntry?.splitFrom && answer.includes(lastEntry.splitFrom)
  const complete = result?.every(r => r.pitch && r.rhythm)
  exercise.innerHTML = sing ? `
    <h2 id="exercise-title" tabindex="-1">Sing from the staff</h2>
    <p class="instruction">Play the starting pitch, then sing both measures on a syllable of your choice. Play the melody afterward to compare.</p>
    <div class="score"><div class="stave"></div></div>
    <div class="row">${clip('start', 'Starting pitch')}${clip('model', 'Compare melody')}</div>
    <p class="hint"><strong>Listen for the skip.</strong> The second measure begins a third above the previous note. Can you hear that distance before you sing it?</p>
    <div class="footer">${button('dictate', 'Continue to dictation →', 'class="btn primary"')}</div>
    ` : `
    <h2 id="exercise-title" tabindex="-1">Write what you hear</h2>
    <p class="instruction">${selected
      ? `Choose a duration, drag the note to a new pitch, or use the pitch buttons. This note can use up to ${room} ${room === 1 ? 'beat' : 'beats'} in its measure. ${selected.beats > 1 ? 'To split this note, choose the beat number above the staff where the second note should start.' : ''} ${hasNeighbor ? 'Choose Merge beneath a neighboring note to hold the earlier pitch across both.' : ''}`
      : insertBefore ? `Choose a pitch on the staff or below to insert a note at the highlighted gap in measure ${measure + 1}.`
      : 'Choose a duration and click the staff to enter a pitch. Use + between notes to insert where a beat is free. Drag a note to change its pitch, or select a note to split or merge it.'}</p>
    <div class="row" style="margin-top:16px">${clip('tonic', 'Tonic (C)')}${clip('target', 'Play dictation')}</div>
    <div class="score"><div class="stave"></div></div>
    ${insertBefore ? button('cancel-insert', 'Cancel insertion', 'class="btn"') : ''}
    ${selected ? `<div class="edit-note"><strong>Editing ${pitches[selected.pitch]}4 in measure ${measure + 1}</strong>
      ${button('done', 'Done editing', 'class="btn"')} ${button('remove', 'Remove note', 'class="btn"')}</div>` : ''}
    <div class="entry"><div><span class="field-label" id="length-label">Duration</span><div class="row" role="group" aria-labelledby="length-label">
      ${durations.map((d, i) => button('length-' + (i + 1), durationIcon(i + 1), `class="choice" aria-label="${d} note" title="${d} note" aria-pressed="${shownDuration === i + 1}" ${i + 1 > room ? 'disabled' : ''}`)).join('')}</div></div>
    <div><span class="field-label" id="pitch-label">${selected ? 'Change pitch' : 'Add pitch'}</span><div class="row" role="group" aria-labelledby="pitch-label">
      ${pitches.map((p, i) => button('pitch-' + i, p, `class="note" aria-label="${selected ? 'Set pitch to' : 'Add'} ${p}4" ${selected ? `aria-pressed="${selected.pitch === i}"` : ''} ${!room ? 'disabled' : ''}`)).join('')}</div></div></div>
    <div class="row" style="margin-top:16px">${button('undo', lastEntry?.mergedFrom ? 'Undo merge' : canRejoin ? 'Undo split' : 'Undo last note', `class="btn" ${canUndo ? '' : 'disabled'}`)}
      ${answer.length ? clip('mine', 'Hear my answer') : ''}<span class="progress">${total} of 6 beats entered</span></div>
    ${lastEntry && !canUndo ? '<p>Free a beat in this measure to restore the original notes.</p>' : ''}
    ${feedback(result)}
    ${complete ? `<div class="footer">${button('next', 'Practice another melody →', 'class="btn primary"')}</div>`
      : !hasCheckedAnswer ? `<div class="footer">${button('check', 'Check my answer', `class="btn primary" ${total === 6 ? '' : 'disabled'}`)}</div>` : ''}`
  const staffEntry = !sing ? {
    measure, selected, insertBefore, beats: shownDuration, grading: result,
    onPitch: pitch => act('pitch-' + pitch, ''),
    onDragStart: prepareDragAudio,
    onAudition: pitch => { void auditionPitch(pitch).catch(audioError) },
    onDragCancel: stopAudition,
    onDrop: (note, pitch) => {
      insertBefore = null
      selected = note
      note.pitch = pitch
      render('select-' + answer.indexOf(note))
    }
  } : undefined
  displayStaff(exercise.querySelector('.stave'), sing ? example : answer, staffEntry)
  if (active) {
    const el = document.querySelector(`[data-action="${active}"]:not(:disabled)`)
    if (el) el.focus({ preventScroll: true })
    else if (active.startsWith('pitch-')) exercise.querySelector('[data-action=next], [data-action=check], #feedback')?.focus({ preventScroll: true })
  }
}
function getClip(action) {
  if (action === 'start') return [example[0]]
  if (action === 'model') return example
  if (action === 'tonic') return [{ pitch: 0, beats: 1 }]
  if (action === 'target') return target
  if (action === 'mine') return answerPlayback(answer)
  if (action.startsWith('bar-')) return measures(target)[Number(action.slice(4))]
}
function newAttempt() {
  target = drawPhrase(used, target)
  selected = null
  insertBefore = null
  entryOrder.length = 0
  answer = []
  hasCheckedAnswer = false
  duration = 1
  savedAttempt = null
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
      await play(notes, () => { if (token === playbackId) { playing = ''; render() } })
    } catch {
      if (token === playbackId) {
        closeAudio()
        render(action)
        audioError()
      }
    }
    return
  }
  if (action === 'sing' || action === 'dictate') {
    selected = null
    insertBefore = null
    stage = action
    render()
    document.querySelector('#exercise-title').focus()
    return
  }
  if (action === 'next') {
    newAttempt()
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
  if (action.startsWith('length-')) {
    const beats = Number(action.slice(7))
    if (beats > room) return
    if (selected) selected.beats = beats
    else duration = beats
  }
  if (action.startsWith('pitch-')) {
    const pitch = Number(action.slice(6))
    if (selected) {
      selected.pitch = pitch
    } else if (duration <= room) {
      const note = { pitch, beats: duration, measure }
      const index = insertBefore ? answer.indexOf(insertBefore) : answer.length
      answer.splice(index, 0, note)
      entryOrder.push({ note })
      insertBefore = null
    }
  }
  if (action === 'remove' && selected) {
    removeNote(selected)
    selected = null
    focus = 'length-1'
  }
  if (action === 'undo') {
    const entry = latestEntry()
    if (!entry || !hasRoomToUnmerge(entry)) return
    const { note, splitFrom, mergedFrom } = entry
    const index = answer.indexOf(note)
    if (splitFrom && answer.includes(splitFrom)) splitFrom.beats += note.beats
    removeNote(note)
    if (mergedFrom) answer.splice(index, 0, ...mergedFrom)
    selected = null
    insertBefore = null
  }
  if (action === 'check') { selected = null; hasCheckedAnswer = true }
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
  newAttempt()
  stage = 'sing'
  render()
})
