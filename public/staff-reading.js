import { pitchLetter, pitchName } from './music.js'
import { enableDragging, middleCY, noteSpan, vexKey } from './staff.js'

const unitOneStaves = [{ clef: 'treble', low: 0, high: 4 }]
const bottomLine = { treble: 2, bass: -10 }
const lines = ['Bottom line', 'Second line from the bottom', 'Middle line', 'Second line from the top', 'Top line']
const spaces = ['First space inside the staff', 'Second space from the bottom', 'Third space from the bottom', 'Top space inside the staff']
const outside = {
  '-2': 'First ledger line below the staff', '-1': 'Space just below the staff',
  9: 'Space just above the staff', 10: 'First ledger line above the staff'
}
const letterChoices = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

// Staff positions count lines and spaces up from the bottom line of the clef.
export function positionLabel(pitch, clef) {
  const position = pitch - bottomLine[clef]
  return outside[position] ?? (position % 2 === 0 ? lines[position / 2] : spaces[(position - 1) / 2])
}

function choosePitch({ low, high }, exclude) {
  const choices = []
  for (let pitch = low; pitch <= high; pitch++) if (pitch !== exclude) choices.push(pitch)
  return choices[Math.floor(Math.random() * choices.length)]
}

function locationOf(pitch, clef) {
  const preposition = (pitch - bottomLine[clef]) % 2 === 0 ? 'on' : 'in'
  return preposition + ' the ' + positionLabel(pitch, clef).toLowerCase()
}

// A round stays on one staff. Units that reach past one octave ask for letter names.
export function newStaffRound(previous, { staves = unitOneStaves, letterNames = false, skill = null } = {}) {
  const staff = staves[Math.floor(Math.random() * staves.length)]
  const identify = choosePitch(staff, previous?.staff === staff ? previous.identify : undefined)
  return {
    staff, letterNames, skill,
    identify, place: choosePitch(staff, identify), naming: true, named: null, selected: null, placementHistory: [],
    submitted: false, attempt: null, checkedAt: null
  }
}

function identified(round) {
  return round.named === (round.letterNames ? pitchLetter(round.identify) : round.identify)
}

// Both snapshots carry the original identification, even if an offline final save arrives first.
export function staffRecord(round, learner) {
  round.attempt ??= crypto.randomUUID()
  return {
    learner, attempt: round.attempt, checked_at: round.checkedAt,
    // Unit 1.1 rounds name no skill, so they keep using the original RPC.
    ...(round.skill ? { skill: round.skill } : {}),
    phrase: `${pitchName(round.identify)} ${pitchName(round.place)}`,
    identified: identified(round),
    placed: round.submitted ? round.selected === round.place : null
  }
}

function drawNote(host, pitch, onPlace, { clef, low, high }) {
  const { Renderer, Stave, StaveNote, TickContext } = VexFlow
  host.replaceChildren()
  const renderer = new Renderer(host, Renderer.Backends.SVG)
  renderer.resize(200, 100)
  host.style.removeProperty('width')
  host.style.removeProperty('height')
  const context = renderer.getContext()
  context.setViewBox(0, 0, 200, 100)
  const stave = new Stave(4, 0, 192).addClef(clef).setContext(context)
  stave.draw()
  const svg = host.querySelector('svg')
  svg.style.removeProperty('width')
  svg.style.removeProperty('height')
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', pitch === null ? `Empty ${clef} staff` : `${clef === 'bass' ? 'Bass' : 'Treble'} staff with a note ${locationOf(pitch, clef)}.`)
  const note = new StaveNote({ keys: [vexKey(pitch ?? low)], clef, duration: 'q', autoStem: true })
  note.setStave(stave).setContext(context)
  new TickContext().addTickable(note).preFormat().setX(65)
  if (pitch !== null) note.draw()
  if (!onPlace) return
  const step = stave.getSpacingBetweenLines() / 2
  const middleC = middleCY(stave, clef)
  const x = stave.getNoteStartX()
  // A short guide makes the ledger-line position visible on an empty staff.
  const center = note.getAbsoluteX() + note.getGlyphWidth() / 2
  if (low <= 0 && high >= 0) svg.insertAdjacentHTML('beforeend', `<path d="M${center - 10} ${middleC}h20" class="ledger-guide"/>`)
  for (let position = low; position <= high; position++) {
    const top = middleC - step * (position + 0.5)
    svg.insertAdjacentHTML('beforeend', `<rect x="${x}" y="${top}" width="${194 - x}" height="${step}" class="staff-position" data-position="${position}"/>`)
  }
  if (pitch !== null) {
    const y = note.getYs()[0]
    const [top, bottom] = noteSpan(note, y)
    svg.insertAdjacentHTML('beforeend', `<rect class="placement-handle" tabindex="-1" x="${center - 10}" y="${top - 6}"
      width="20" height="${bottom - top + 14}" fill="none" stroke="none" pointer-events="all"/>`)
    const handle = svg.lastElementChild
    const position = { note: { pitch, beats: 1 }, x: note.getAbsoluteX(), y, group: note.getSVGElement() }
    enableDragging(svg, step, target => target === handle ? position : null, {
      selected: position.note, low, high, onPitch: onPlace, onDrop: (_, newPitch) => onPlace(newPitch)
    })
  }
  svg.addEventListener('click', event => {
    const index = event.target.dataset.position
    if (index !== undefined) onPlace(Number(index))
  })
}

export function renderStaffReading(container, round, save, nextRound) {
  const { naming, named, selected, submitted, identify, place, staff, letterNames } = round
  const { clef } = staff
  const name = pitchName
  const range = Array.from({ length: staff.high - staff.low + 1 }, (_, i) => staff.low + i)
  const title = naming ? 'Identify the note' : submitted ? 'Staff-reading results' : `Place ${name(place)} on the ${clef} staff`
  const instruction = naming ? `Which note is shown on the ${clef} staff?`
    : submitted ? `The staff shows ${name(place)} in its correct position.`
    : 'Tap the staff or use the position menu to place your note. Drag it up or down to change it, or undo a placement before checking.'
  container.innerHTML = `<h2 id="exercise-title" tabindex="-1">${title}</h2>
    <p class="instruction">${instruction}</p><div class="score"><div class="reading-staff"></div></div>
    <div class="reading-controls"></div>`
  const controls = container.querySelector('.reading-controls')
  const redraw = selector => {
    renderStaffReading(container, round, save, nextRound)
    container.querySelector(selector)?.focus({ preventScroll: true })
  }
  const host = container.querySelector('.reading-staff')
  const updatePlacement = () => {
    controls.querySelector('select').value = round.selected === null ? '' : String(round.selected)
    controls.querySelector('.undo-placement').disabled = !round.placementHistory.length
    controls.querySelector('.primary').disabled = round.selected === null
    drawNote(host, round.selected, selectPosition, staff)
  }
  const selectPosition = pitch => {
    if (round.selected === pitch) return
    round.placementHistory.push(round.selected)
    round.selected = pitch
    updatePlacement()
  }
  const displayed = naming ? identify : submitted ? place : selected
  drawNote(host, displayed, !naming && !submitted ? selectPosition : null, staff)
  // A letter answer is shown as given. A pitch answer carries its octave.
  const answered = () => letterNames ? named : name(named)
  if (naming && named === null) {
    const choices = letterNames ? letterChoices.map(letter => [letter, letter]) : range.map(pitch => [pitch, name(pitch)])
    controls.innerHTML = `<div class="row">${choices.map(([value, label]) =>
      `<button class="note" type="button" data-name="${value}">${label}</button>`).join('')}</div>`
    controls.addEventListener('click', event => {
      const choice = event.target.dataset.name
      if (choice === undefined || round.named !== null) return
      round.named = letterNames ? choice : Number(choice)
      round.checkedAt = new Date().toISOString()
      save(round)
      redraw('.feedback')
    })
  } else if (naming) {
    const matched = identified(round)
    controls.innerHTML = `<div class="feedback ${matched ? 'correct' : 'retry'}" tabindex="-1">
      <p><strong>${matched ? 'Correct.' : 'You chose ' + answered() + '.'}</strong> ${name(identify)} sits ${locationOf(identify, clef)}.</p>
      </div><div class="footer"><button class="btn primary">Continue to placement →</button></div>`
    controls.querySelector('button').onclick = () => { round.naming = false; redraw('h2') }
  } else if (!submitted) {
    controls.innerHTML = `<label class="field-label" for="staff-position">Staff position</label>
      <div class="row"><select id="staff-position" class="btn"><option value="" disabled ${selected === null ? 'selected' : ''}>Choose a position</option>
      ${range.map(pitch => `<option value="${pitch}" ${selected === pitch ? 'selected' : ''}>${positionLabel(pitch, clef)}</option>`).join('')}</select>
      <button type="button" class="btn undo-placement" ${round.placementHistory.length ? '' : 'disabled'}>Undo placement</button></div>
      <div class="footer"><button class="btn primary" ${selected === null ? 'disabled' : ''}>Check placement</button></div>`
    controls.querySelector('select').onchange = event => selectPosition(Number(event.target.value))
    controls.querySelector('.undo-placement').onclick = () => {
      round.selected = round.placementHistory.pop()
      updatePlacement()
      if (round.selected === null) controls.querySelector('select').focus()
    }
    controls.querySelector('.primary').onclick = () => {
      if (round.selected === null || round.submitted) return
      round.submitted = true
      save(round)
      redraw('h2')
    }
  } else {
    const wasIdentified = identified(round)
    const placed = selected === place
    controls.innerHTML = `<div class="feedback">
      <p><strong>Identification ${wasIdentified ? '1/1' : '0/1'}</strong> · You named ${answered()}. The note was ${name(identify)}.</p>
      <p><strong>Placement ${placed ? '1/1' : '0/1'}</strong> · ${placed ? 'Correct.' : 'You placed ' + name(selected) + '.'} ${name(place)} sits ${locationOf(place, clef)}.</p>
      </div><div class="footer"><button class="btn primary">Practice another pair →</button></div>`
    controls.querySelector('button').onclick = nextRound
  }
}
